import type {
  CashAccount,
  ChangeLogEntry,
  CollectionsState,
  Debt,
  ExpenseRecord,
  InventoryItem,
  Receivable,
  RecordBase,
  Transaction,
  UserProfile
} from "../../core/transactions/transaction-types";
import { fromMoneyCents, toMoneyCents } from "../../utils/format";
import { toTimeIndex } from "../../utils/dates";

const emptyTrace = (): Pick<RecordBase, "createdAt" | "updatedAt" | "deleted" | "deletedAt" | "changeLog"> => {
  const now = new Date().toISOString();
  return {
    createdAt: now,
    updatedAt: now,
    deleted: false,
    deletedAt: null,
    changeLog: []
  };
};

const normalizeChangeLog = (value: unknown): ChangeLogEntry[] => (Array.isArray(value) ? (value as ChangeLogEntry[]) : []);

const withBase = <T extends { id: string; ownerId: string }>(record: T & Partial<RecordBase>) => ({
  ...emptyTrace(),
  ...record,
  deleted: Boolean(record.deleted),
  deletedAt: record.deletedAt ?? null,
  changeLog: normalizeChangeLog(record.changeLog)
});

export const normalizeDebt = (record: any): Debt =>
  withBase({
    id: record.id,
    ownerId: record.ownerId,
    name: record.name ?? "",
    note: record.note ?? "",
    initialAmountCents: Number(record.initialAmountCents ?? toMoneyCents(record.initialAmount ?? 0)),
    initialAmount: fromMoneyCents(Number(record.initialAmountCents ?? toMoneyCents(record.initialAmount ?? 0))),
    category: record.category ?? "General",
    cashAccountId: record.cashAccountId ?? ""
  });

export const normalizeReceivable = (record: any): Receivable =>
  withBase({
    id: record.id,
    ownerId: record.ownerId,
    name: record.name ?? "",
    note: record.note ?? "",
    initialAmountCents: Number(record.initialAmountCents ?? toMoneyCents(record.initialAmount ?? 0)),
    initialAmount: fromMoneyCents(Number(record.initialAmountCents ?? toMoneyCents(record.initialAmount ?? 0))),
    category: record.category ?? "General",
    cashAccountId: record.cashAccountId ?? ""
  });

export const normalizeCashAccount = (record: any): CashAccount =>
  withBase({
    id: record.id,
    ownerId: record.ownerId,
    name: record.name ?? "",
    note: record.note ?? "",
    kind: record.kind ?? "Caja",
    openingBalanceCents: Number(record.openingBalanceCents ?? toMoneyCents(record.openingBalance ?? 0)),
    openingBalance: fromMoneyCents(Number(record.openingBalanceCents ?? toMoneyCents(record.openingBalance ?? 0)))
  });

export const normalizeExpense = (record: any): ExpenseRecord =>
  withBase({
    id: record.id,
    ownerId: record.ownerId,
    name: record.name ?? "",
    note: record.note ?? "",
    category: record.category ?? "Operativo",
    amountCents: Number(record.amountCents ?? toMoneyCents(record.amount ?? 0)),
    amount: fromMoneyCents(Number(record.amountCents ?? toMoneyCents(record.amount ?? 0))),
    cashAccountId: record.cashAccountId ?? ""
  });

export const normalizeInventory = (record: any): InventoryItem =>
  withBase({
    id: record.id,
    ownerId: record.ownerId,
    name: record.name ?? "",
    sku: record.sku ?? "",
    note: record.note ?? "",
    category: record.category ?? "Inventario",
    costPriceCents: Number(record.costPriceCents ?? toMoneyCents(record.costPrice ?? 0)),
    salePriceCents: Number(record.salePriceCents ?? toMoneyCents(record.salePrice ?? 0)),
    costPrice: fromMoneyCents(Number(record.costPriceCents ?? toMoneyCents(record.costPrice ?? 0))),
    salePrice: fromMoneyCents(Number(record.salePriceCents ?? toMoneyCents(record.salePrice ?? 0)))
  });

export const normalizeTransaction = (record: any): Transaction =>
  (() => {
    const effectiveAt = record.effectiveAt ?? record.timestamp ?? record.createdAt ?? new Date().toISOString();
    const timeIndex = toTimeIndex(effectiveAt);
    return withBase({
      id: record.id,
      ownerId: record.ownerId,
      module: record.module ?? "transactions",
      type: record.type ?? "adjustment",
      direction: record.direction ?? "internal",
      category: record.category ?? "General",
      name: record.name ?? "",
      amountCents: Number(record.amountCents ?? toMoneyCents(record.amount ?? 0)),
      amount: fromMoneyCents(Number(record.amountCents ?? toMoneyCents(record.amount ?? 0))),
      effectiveAt,
      year: record.year ?? timeIndex.year,
      month: record.month ?? timeIndex.month,
      week: record.week ?? timeIndex.week,
      day: record.day ?? timeIndex.day,
      notes: String(record.notes ?? record.metadata?.note ?? ""),
      history: Array.isArray(record.history) ? record.history : [],
      relatedEntityId: record.relatedEntityId ?? record.related_entity_id ?? "",
      relatedEntityType: record.relatedEntityType ?? undefined,
      accountImpact: record.accountImpact ?? {
        cashAccountId: record.metadata?.cashAccountId ?? "",
        fromCashAccountId: record.metadata?.fromAccountId ?? "",
        toCashAccountId: record.metadata?.toAccountId ?? ""
      },
      metadata: record.metadata ?? {}
    });
  })();

export const normalizeUser = (record: any): UserProfile =>
  withBase({
    id: record.id,
    ownerId: record.ownerId,
    name: record.name ?? "Operador",
    deviceLabel: record.deviceLabel ?? "Browser"
  });

export const createEmptyCollections = (): CollectionsState => ({
  users: [],
  debts: [],
  receivables: [],
  transactions: [],
  inventory: [],
  cash_accounts: [],
  expenses: []
});
