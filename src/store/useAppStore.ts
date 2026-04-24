import { startTransition, useDeferredValue, useEffect, useMemo, useState } from "react";
import { bootstrapRealtimeCollections, getBackendStatus, subscribeBackendStatus } from "../data/firebase/client";
import { createEmptyCollections, normalizeCashAccount, normalizeDebt, normalizeExpense, normalizeInventory, normalizeReceivable, normalizeTransaction, normalizeUser } from "../data/adapters/normalizers";
import type { CashAccount, CollectionsState, Debt, ExpenseRecord, InventoryItem, LedgerTab, Receivable, RouteId, SearchResult, SessionSnapshot, Transaction } from "../core/transactions/transaction-types";
import { initializePinSession, lockSession, unlockSession, updatePin } from "../core/session/pin.service";
import { appName, defaultRoute } from "../core/constants";
import { computeDashboardSummary, getActiveCollections } from "../core/calculations/calculations.service";
import { searchAllModules } from "../core/search/search.service";
import { buildEntityLedger } from "../core/selectors/entity-ledger.selectors";
import {
  addCashMovement,
  addDebtMovement,
  addInventoryMovement,
  addReceivableMovement,
  createManualTransaction,
  createCashAccountEntity,
  createDebtEntity,
  createExpenseEntity,
  createInventoryItemEntity,
  createReceivableEntity,
  transferBetweenAccounts,
  updateCashAccountEntity,
  updateDebtEntity,
  updateExpenseEntity,
  updateInventoryEntity,
  updateReceivableEntity,
  updateTransactionEntity
} from "../core/transactions/transactions.service";
import { deleteEntity } from "../core/transactions/delete.service";
import { parseSmartCommand } from "../core/smart-entry/parseSmartCommand";
import { nowIso } from "../utils/dates";
import { usersRepository } from "../data/repositories/domain.repositories";
import { buildResumenTiempo, createInitialTimeFilter, matchesFiltroTiempo } from "../core/date/date.service";
import type { FiltroTiempo } from "../core/date/date.types";
import { construirArbolRegistros } from "../services/registro.service";
import { filtrarMovimientosPorTiempo } from "../services/movimiento.service";

type DrawerState =
  | { kind: "none" }
  | { kind: "entity"; module: RouteId; entityId: string; tab: LedgerTab }
  | { kind: "transaction"; transactionId: string }
  | { kind: "confirmSmart"; draft: ReturnType<typeof parseSmartCommand> };

type Toast = { tone: "error" | "success" | "neutral"; message: string } | null;

const ensureUserProfile = async (ownerId: string) => {
  await usersRepository.save({
    id: ownerId,
    ownerId,
    name: "Operador",
    deviceLabel: navigator.userAgent.includes("Mobile") ? "Mobile" : "Desktop",
    createdAt: nowIso(),
    updatedAt: nowIso(),
    deleted: false,
    deletedAt: null,
    changeLog: []
  });
};

export const useAppStore = () => {
  const [route, setRoute] = useState<RouteId>(defaultRoute);
  const [session, setSession] = useState<SessionSnapshot>({ userId: "", unlocked: false });
  const [data, setData] = useState<CollectionsState>(createEmptyCollections());
  const [backend, setBackend] = useState(getBackendStatus());
  const [drawer, setDrawer] = useState<DrawerState>({ kind: "none" });
  const [toast, setToast] = useState<Toast>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [smartEntryInput, setSmartEntryInput] = useState("");
  const [timeFilter, setTimeFilter] = useState<FiltroTiempo>(createInitialTimeFilter());

  useEffect(() => {
    let stopRealtime = () => {};
    void initializePinSession().then(async (nextSession) => {
      setSession(nextSession);
      await ensureUserProfile(nextSession.userId);
      if (nextSession.unlocked) {
        stopRealtime = bootstrapRealtimeCollections(nextSession.userId, (name, records) => {
          console.log("DATA REAL:", name, records);
          startTransition(() => {
            setData((current) => ({
              ...current,
              [name]:
                name === "users"
                  ? records.map(normalizeUser)
                  : name === "debts"
                    ? records.map(normalizeDebt)
                    : name === "receivables"
                      ? records.map(normalizeReceivable)
                      : name === "transactions"
                        ? records.map(normalizeTransaction)
                        : name === "inventory"
                          ? records.map(normalizeInventory)
                          : name === "cash_accounts"
                            ? records.map(normalizeCashAccount)
                            : records.map(normalizeExpense)
            }));
          });
        });
      }
    });

    const unsubscribeBackend = subscribeBackendStatus(setBackend);
    return () => {
      stopRealtime();
      unsubscribeBackend();
    };
  }, []);

  const activeData = useMemo(() => getActiveCollections(data), [data]);
  const registryTree = useMemo(() => construirArbolRegistros(activeData), [activeData]);
  const searchResults = useMemo(() => searchAllModules(activeData, deferredSearchQuery), [activeData, deferredSearchQuery]);
  const timeSummary = useMemo(() => buildResumenTiempo(timeFilter), [timeFilter]);

  const scopedCollections = useMemo<CollectionsState>(
    () => ({
      ...activeData,
      debts: activeData.debts.filter((item) => matchesFiltroTiempo(item.createdAt, timeFilter)),
      receivables: activeData.receivables.filter((item) => matchesFiltroTiempo(item.createdAt, timeFilter)),
      inventory: activeData.inventory.filter((item) => matchesFiltroTiempo(item.createdAt, timeFilter)),
      cash_accounts: activeData.cash_accounts.filter((item) => matchesFiltroTiempo(item.createdAt, timeFilter)),
      expenses: activeData.expenses.filter((item) => matchesFiltroTiempo(item.createdAt, timeFilter)),
      transactions: filtrarMovimientosPorTiempo(activeData.transactions, timeFilter)
    }),
    [activeData, timeFilter]
  );
  const dashboard = useMemo(() => computeDashboardSummary(scopedCollections), [scopedCollections]);

  const selectedEntity = useMemo(() => {
    if (drawer.kind !== "entity") return null;
    if (drawer.module === "debts") return activeData.debts.find((item) => item.id === drawer.entityId) || null;
    if (drawer.module === "receivables") return activeData.receivables.find((item) => item.id === drawer.entityId) || null;
    if (drawer.module === "inventory") return activeData.inventory.find((item) => item.id === drawer.entityId) || null;
    if (drawer.module === "cash") return activeData.cash_accounts.find((item) => item.id === drawer.entityId) || null;
    if (drawer.module === "expenses") return activeData.expenses.find((item) => item.id === drawer.entityId) || null;
    return null;
  }, [activeData, drawer]);

  const selectedTransaction = useMemo(
    () => (drawer.kind === "transaction" ? activeData.transactions.find((item) => item.id === drawer.transactionId) || null : null),
    [activeData.transactions, drawer]
  );

  const ledgerForDrawer = useMemo(() => {
    if (!selectedEntity || drawer.kind !== "entity") return null;
    if (drawer.module === "debts") return buildEntityLedger(selectedEntity as Debt, activeData.transactions, "debt");
    if (drawer.module === "receivables") return buildEntityLedger(selectedEntity as Receivable, activeData.transactions, "receivable");
    if (drawer.module === "inventory") return buildEntityLedger(selectedEntity as InventoryItem, activeData.transactions, "inventory");
    if (drawer.module === "cash") return buildEntityLedger(selectedEntity as CashAccount, activeData.transactions, "cash");
    if (drawer.module === "expenses") return buildEntityLedger(selectedEntity as ExpenseRecord, activeData.transactions, "expense");
    return null;
  }, [activeData.transactions, drawer, selectedEntity]);

  const runAction = async (operation: () => Promise<void>, message: string) => {
    try {
      await operation();
      setToast({ tone: "success", message });
    } catch (error) {
      setToast({ tone: "error", message: error instanceof Error ? error.message : "Operacion fallida." });
    }
  };

  const context = { ownerId: session.userId, state: activeData };

  const actions = {
    createDebt: (input: { name: string; initialAmount: number | string; note?: string; category?: string; cashAccountId?: string }) => runAction(() => createDebtEntity(context, input), "Deuda registrada."),
    addDebtMovement: (input: { debtId: string; amount: number | string; action: "debt_payment" | "debt_increase"; cashAccountId?: string; note?: string }) =>
      runAction(() => addDebtMovement(context, input), input.action === "debt_payment" ? "Abono registrado." : "Aumento registrado."),
    updateDebt: (entity: Debt, updates: Partial<Debt>) => runAction(async () => void (await updateDebtEntity(entity, updates)), "Deuda actualizada."),
    archiveDebt: (entity: Debt) => runAction(() => deleteEntity({ state: activeData }, { type: "debt", entity }), "Deuda eliminada."),
    createReceivable: (input: { name: string; initialAmount: number | string; note?: string; category?: string; cashAccountId?: string }) =>
      runAction(() => createReceivableEntity(context, input), "Cobro registrado."),
    addReceivableMovement: (input: { receivableId: string; amount: number | string; action: "receivable_collection" | "receivable_increase"; cashAccountId?: string; note?: string }) =>
      runAction(() => addReceivableMovement(context, input), input.action === "receivable_collection" ? "Cobro aplicado." : "Aumento registrado."),
    updateReceivable: (entity: Receivable, updates: Partial<Receivable>) => runAction(async () => void (await updateReceivableEntity(entity, updates)), "Cuenta por cobrar actualizada."),
    archiveReceivable: (entity: Receivable) => runAction(() => deleteEntity({ state: activeData }, { type: "receivable", entity }), "Cuenta por cobrar eliminada."),
    createCashAccount: (input: { name: string; kind: string; openingBalance: number | string; note?: string }) => runAction(() => createCashAccountEntity(context, input), "Caja registrada."),
    addCashMovement: (input: { cashAccountId: string; name: string; amount: number | string; type: "income" | "expense"; category: string; note?: string }) =>
      runAction(() => addCashMovement(context, input), "Movimiento de caja registrado."),
    transferBetweenAccounts: (input: { fromAccountId: string; toAccountId: string; amount: number | string; name: string; note?: string }) =>
      runAction(() => transferBetweenAccounts(context, input), "Transferencia registrada."),
    updateCashAccount: (entity: CashAccount, updates: Partial<CashAccount>) => runAction(async () => void (await updateCashAccountEntity(entity, updates)), "Caja actualizada."),
    archiveCashAccount: (entity: CashAccount) => runAction(() => deleteEntity({ state: activeData }, { type: "cash", entity }), "Caja eliminada."),
    createExpense: (input: { name: string; amount: number | string; category: string; note?: string; cashAccountId?: string }) => runAction(() => createExpenseEntity(context, input), "Gasto registrado."),
    updateExpense: (entity: ExpenseRecord, updates: Partial<ExpenseRecord>) => runAction(async () => void (await updateExpenseEntity(entity, updates)), "Gasto actualizado."),
    archiveExpense: (entity: ExpenseRecord) => runAction(() => deleteEntity({ state: activeData }, { type: "expense", entity }), "Gasto eliminado."),
    createInventoryItem: (input: { name: string; sku?: string; note?: string; category?: string; costPrice: number | string; salePrice: number | string }) =>
      runAction(() => createInventoryItemEntity(context, input), "Producto registrado."),
    addInventoryMovement: (input: { inventoryId: string; movementType: "purchased" | "sold" | "lost" | "adjustment"; quantity: number; unitPrice?: number | string; cashAccountId?: string; note?: string }) =>
      runAction(() => addInventoryMovement(context, input), "Movimiento de stock registrado."),
    updateInventoryItem: (entity: InventoryItem, updates: Partial<InventoryItem>) => runAction(async () => void (await updateInventoryEntity(entity, updates)), "Producto actualizado."),
    archiveInventoryItem: (entity: InventoryItem) => runAction(() => deleteEntity({ state: activeData }, { type: "inventory", entity }), "Producto eliminado."),
    updateTransaction: (entity: Transaction, updates: Partial<Transaction>) => runAction(async () => void (await updateTransactionEntity(entity, updates)), "Movimiento actualizado."),
    archiveTransaction: (entity: Transaction) => runAction(() => deleteEntity({ state: activeData }, { type: "transaction", entity }), "Movimiento eliminado."),
    createManualTransaction: (input: { name: string; amount: number | string; type: "income" | "expense" | "transfer"; category: string; note?: string; effectiveAt?: string }) =>
      runAction(() => createManualTransaction(context, input), "Movimiento registrado.")
  };

  const performSmartEntry = () => {
    const draft = parseSmartCommand(smartEntryInput);
    if (!draft) {
      setToast({ tone: "error", message: "No pude interpretar ese comando." });
      return;
    }
    setDrawer({ kind: "confirmSmart", draft });
  };

  const confirmSmartDraft = async (overrides?: Record<string, string | number>) => {
    if (drawer.kind !== "confirmSmart" || !drawer.draft) return;
    const fields = { ...drawer.draft.fields, ...overrides };
    const action = drawer.draft.kind;
    if (action === "createDebt") {
      await actions.createDebt({ name: String(fields.name || ""), initialAmount: String(fields.initialAmount || ""), category: "General" });
      setRoute("debts");
    } else if (action === "createExpense") {
      await actions.createExpense({ name: String(fields.name || ""), amount: Number(fields.amount || 0), category: String(fields.category || "Operativo") });
      setRoute("expenses");
    } else if (action === "inventorySale") {
      const item = activeData.inventory.find((record) => record.name.toLowerCase() === String(fields.name || "").toLowerCase());
      if (!item) {
        setToast({ tone: "error", message: "No encontre ese producto para registrar la venta." });
        return;
      }
      await actions.addInventoryMovement({ inventoryId: item.id, movementType: "sold", quantity: Number(fields.quantity || 0) });
      setRoute("inventory");
    } else {
      const debt = activeData.debts.find((record) => record.name.toLowerCase() === String(fields.name || "").toLowerCase());
      if (!debt) {
        setToast({ tone: "error", message: "No encontre esa deuda para registrar el movimiento." });
        return;
      }
      await actions.addDebtMovement({ debtId: debt.id, amount: String(fields.amount || ""), action: action === "payDebt" ? "debt_payment" : "debt_increase" });
      setRoute("debts");
    }
    setSmartEntryInput("");
    setDrawer({ kind: "none" });
  };

  const unlock = async (pin: string) => {
    const ok = await unlockSession(pin);
    if (!ok) {
      setToast({ tone: "error", message: "PIN incorrecto." });
      return;
    }
    setSession((current) => ({ ...current, unlocked: true }));
    window.location.reload();
  };

  return {
    appName,
    route,
    setRoute,
    session,
    data,
    activeData,
    scopedCollections,
    dashboard,
    backend,
    registryTree,
    timeFilter,
    setTimeFilter,
    timeSummary,
    searchQuery,
    deferredSearchQuery,
    searchResults,
    drawer,
    toast,
    smartEntryInput,
    setSearchQuery,
    setSmartEntryInput,
    openEntity: (module: RouteId, entityId: string, tab: LedgerTab = "summary") => setDrawer({ kind: "entity", module, entityId, tab }),
    openTransaction: (transactionId: string) => setDrawer({ kind: "transaction", transactionId }),
    setDrawerTab: (tab: LedgerTab) => setDrawer((current) => (current.kind === "entity" ? { ...current, tab } : current)),
    closeDrawer: () => setDrawer({ kind: "none" }),
    dismissToast: () => setToast(null),
    performSmartEntry,
    confirmSmartDraft,
    unlock,
    lock: () => {
      lockSession();
      setSession((current) => ({ ...current, unlocked: false }));
      setDrawer({ kind: "none" });
    },
    changePin: async (currentPin: string, nextPin: string) => {
      const ok = await updatePin(currentPin, nextPin);
      setToast({ tone: ok ? "success" : "error", message: ok ? "PIN actualizado." : "No se pudo actualizar el PIN." });
    },
    actions,
    ledgerForDrawer,
    selectedEntity,
    selectedTransaction
  };
};
