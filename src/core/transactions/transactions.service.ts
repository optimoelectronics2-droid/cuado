import { nowIso } from "../../utils/dates";
import type {
  CashAccount,
  CollectionsState,
  Debt,
  ExpenseRecord,
  InventoryItem,
  Receivable,
  Transaction,
  TransactionAccountImpact
} from "./transaction-types";
import {
  cashRepository,
  debtRepository,
  expenseRepository,
  inventoryRepository,
  receivableRepository,
  transactionRepository
} from "../../data/repositories/domain.repositories";
import { buildChangeLogEntry } from "../../data/repositories/base.repository";
import { fromMoneyCents, toMoneyAmount, toMoneyCents } from "../../utils/format";
import { toTimeIndex } from "../../utils/dates";

type Context = {
  ownerId: string;
  state: CollectionsState;
};

const requirePositiveAmount = (value: string | number, label = "Monto") => {
  const amountCents = toMoneyCents(value);
  if (amountCents <= 0) {
    throw new Error(`${label} inválido`);
  }
  return fromMoneyCents(amountCents);
};

const normalizeMoneyValue = (value: string | number, label = "Monto") => {
  try {
    return toMoneyAmount(value);
  } catch {
    throw new Error(`${label} inválido`);
  }
};

const makeRecordBase = (ownerId: string) => {
  const stamp = nowIso();
  return {
    ownerId,
    createdAt: stamp,
    updatedAt: stamp,
    deleted: false,
    deletedAt: null,
    changeLog: []
  };
};

const buildTransactionTimeFields = (effectiveAt: string) => {
  const timeIndex = toTimeIndex(effectiveAt);
  return {
    year: timeIndex.year,
    month: timeIndex.month,
    week: timeIndex.week,
    day: timeIndex.day
  };
};

const createTransaction = async ({
  ownerId,
  module,
  type,
  direction,
  amount,
  category,
  name,
  relatedEntityId,
  relatedEntityType,
  metadata = {},
  accountImpact = {}
}: {
  ownerId: string;
  module: Transaction["module"];
  type: Transaction["type"];
  direction: Transaction["direction"];
  amount: number | string;
  category: string;
  name: string;
  relatedEntityId?: string;
  relatedEntityType?: Transaction["relatedEntityType"];
  metadata?: Record<string, unknown>;
  accountImpact?: TransactionAccountImpact;
}) => {
  const amountCents = toMoneyCents(amount);
  const effectiveAt = nowIso();
  const payload: Transaction = {
    id: crypto.randomUUID(),
    ...makeRecordBase(ownerId),
    module,
    type,
    direction,
    amountCents,
    amount: fromMoneyCents(amountCents),
    category,
    name,
    effectiveAt,
    ...buildTransactionTimeFields(effectiveAt),
    notes: String(metadata["note"] || ""),
    history: [],
    relatedEntityId,
    relatedEntityType,
    accountImpact,
    metadata
  };
  console.log("REGISTRO:", payload);
  await transactionRepository.save(payload);
  return payload;
};

export const createDebtEntity = async (context: Context, input: { name: string; initialAmount: number | string; note?: string; category?: string; cashAccountId?: string }) => {
  const initialAmountCents = toMoneyCents(input.initialAmount);
  const debt: Debt = {
    id: crypto.randomUUID(),
    ...makeRecordBase(context.ownerId),
    name: input.name,
    note: input.note || "",
    initialAmountCents,
    initialAmount: fromMoneyCents(initialAmountCents),
    category: input.category || "General",
    cashAccountId: input.cashAccountId || ""
  };
  await debtRepository.save(debt);
  console.log("MONTO GUARDADO:", initialAmountCents);
  await createTransaction({
    ownerId: context.ownerId,
    module: "debts",
    type: "expense",
    direction: "out",
    amount: debt.initialAmount,
    category: "Deuda inicial",
    name: debt.name,
    relatedEntityId: debt.id,
    relatedEntityType: "debt",
    metadata: { action: "debt_created", note: input.note || "" },
    accountImpact: { cashAccountId: debt.cashAccountId }
  });
};

export const addDebtMovement = async (
  context: Context,
  input: { debtId: string; amount: number | string; action: "debt_payment" | "debt_increase"; cashAccountId?: string; note?: string }
) => {
  const debt = context.state.debts.find((item) => item.id === input.debtId);
  if (!debt) {
    throw new Error("No se encontro la deuda.");
  }
  await createTransaction({
    ownerId: context.ownerId,
    module: "debts",
    type: "expense",
    direction: "out",
    amount: requirePositiveAmount(input.amount),
    category: input.action === "debt_payment" ? "Abono a deuda" : "Aumento de deuda",
    name: debt.name,
    relatedEntityId: debt.id,
    relatedEntityType: "debt",
    metadata: { action: input.action, note: input.note || "" },
    accountImpact: { cashAccountId: input.cashAccountId || debt.cashAccountId || "" }
  });
};

export const updateDebtEntity = async (debt: Debt, updates: Partial<Debt>) =>
  debtRepository.update(debt, {
    ...updates,
    ...(updates.initialAmount !== undefined
      ? {
          initialAmountCents: toMoneyCents(updates.initialAmount),
          initialAmount: fromMoneyCents(toMoneyCents(updates.initialAmount))
        }
      : {})
  });
export const archiveDebtEntity = async (debt: Debt, state: CollectionsState) => {
  await debtRepository.archive(debt);
  await Promise.all(
    state.transactions
      .filter((item) => item.relatedEntityId === debt.id)
      .map((transaction) => transactionRepository.archive(transaction))
  );
};

export const createReceivableEntity = async (context: Context, input: { name: string; initialAmount: number | string; note?: string; category?: string; cashAccountId?: string }) => {
  const initialAmountCents = toMoneyCents(input.initialAmount);
  const receivable: Receivable = {
    id: crypto.randomUUID(),
    ...makeRecordBase(context.ownerId),
    name: input.name,
    note: input.note || "",
    initialAmountCents,
    initialAmount: fromMoneyCents(initialAmountCents),
    category: input.category || "General",
    cashAccountId: input.cashAccountId || ""
  };
  await receivableRepository.save(receivable);
  console.log("MONTO GUARDADO:", initialAmountCents);
  await createTransaction({
    ownerId: context.ownerId,
    module: "receivables",
    type: "income",
    direction: "in",
    amount: receivable.initialAmount,
    category: "Cobro inicial",
    name: receivable.name,
    relatedEntityId: receivable.id,
    relatedEntityType: "receivable",
    metadata: { action: "receivable_created", note: input.note || "" },
    accountImpact: { cashAccountId: receivable.cashAccountId }
  });
};

export const addReceivableMovement = async (
  context: Context,
  input: { receivableId: string; amount: number | string; action: "receivable_collection" | "receivable_increase"; cashAccountId?: string; note?: string }
) => {
  const receivable = context.state.receivables.find((item) => item.id === input.receivableId);
  if (!receivable) {
    throw new Error("No se encontro la cuenta por cobrar.");
  }
  await createTransaction({
    ownerId: context.ownerId,
    module: "receivables",
    type: "income",
    direction: "in",
    amount: requirePositiveAmount(input.amount),
    category: input.action === "receivable_collection" ? "Cobro recibido" : "Aumento por cobrar",
    name: receivable.name,
    relatedEntityId: receivable.id,
    relatedEntityType: "receivable",
    metadata: { action: input.action, note: input.note || "" },
    accountImpact: { cashAccountId: input.cashAccountId || receivable.cashAccountId || "" }
  });
};

export const updateReceivableEntity = async (receivable: Receivable, updates: Partial<Receivable>) =>
  receivableRepository.update(receivable, {
    ...updates,
    ...(updates.initialAmount !== undefined
      ? {
          initialAmountCents: toMoneyCents(updates.initialAmount),
          initialAmount: fromMoneyCents(toMoneyCents(updates.initialAmount))
        }
      : {})
  });
export const archiveReceivableEntity = async (receivable: Receivable, state: CollectionsState) => {
  await receivableRepository.archive(receivable);
  await Promise.all(
    state.transactions
      .filter((item) => item.relatedEntityId === receivable.id)
      .map((transaction) => transactionRepository.archive(transaction))
  );
};

export const createCashAccountEntity = async (context: Context, input: { name: string; kind: string; openingBalance: number | string; note?: string }) => {
  const openingBalanceCents = toMoneyCents(input.openingBalance);
  const cash: CashAccount = {
    id: crypto.randomUUID(),
    ...makeRecordBase(context.ownerId),
    name: input.name,
    note: input.note || "",
    kind: input.kind,
    openingBalanceCents,
    openingBalance: fromMoneyCents(openingBalanceCents)
  };
  console.log("MONTO GUARDADO:", openingBalanceCents);
  await cashRepository.save(cash);
};

export const addCashMovement = async (
  context: Context,
  input: { cashAccountId: string; name: string; amount: number | string; type: "income" | "expense"; category: string; note?: string }
) => {
  await createTransaction({
    ownerId: context.ownerId,
    module: "cash",
    type: input.type,
    direction: input.type === "income" ? "in" : "out",
    amount: requirePositiveAmount(input.amount),
    category: input.category,
    name: input.name,
    relatedEntityId: input.cashAccountId,
    relatedEntityType: "cash_account",
    metadata: { action: "cash_movement", note: input.note || "" },
    accountImpact: { cashAccountId: input.cashAccountId }
  });
};

export const transferBetweenAccounts = async (
  context: Context,
  input: { fromAccountId: string; toAccountId: string; amount: number | string; name: string; note?: string }
) => {
  await createTransaction({
    ownerId: context.ownerId,
    module: "cash",
    type: "transfer",
    direction: "internal",
    amount: requirePositiveAmount(input.amount),
    category: "Transferencia",
    name: input.name,
    relatedEntityId: input.fromAccountId,
    relatedEntityType: "cash_account",
    metadata: { action: "cash_transfer", note: input.note || "" },
    accountImpact: { fromCashAccountId: input.fromAccountId, toCashAccountId: input.toAccountId }
  });
};

export const updateCashAccountEntity = async (account: CashAccount, updates: Partial<CashAccount>) =>
  cashRepository.update(account, {
    ...updates,
    ...(updates.openingBalance !== undefined
      ? {
          openingBalanceCents: toMoneyCents(updates.openingBalance),
          openingBalance: fromMoneyCents(toMoneyCents(updates.openingBalance))
        }
      : {})
  });
export const archiveCashAccountEntity = async (account: CashAccount, state: CollectionsState) => {
  await cashRepository.archive(account);
  await Promise.all(
    state.transactions
      .filter((item) => {
        const impact = item.accountImpact || {};
        return impact.cashAccountId === account.id || impact.fromCashAccountId === account.id || impact.toCashAccountId === account.id;
      })
      .map((transaction) => transactionRepository.archive(transaction))
  );
};

export const createExpenseEntity = async (
  context: Context,
  input: { name: string; amount: number | string; category: string; note?: string; cashAccountId?: string }
) => {
  const amountCents = toMoneyCents(input.amount);
  const expense: ExpenseRecord = {
    id: crypto.randomUUID(),
    ...makeRecordBase(context.ownerId),
    name: input.name,
    note: input.note || "",
    amountCents,
    amount: fromMoneyCents(amountCents),
    category: input.category,
    cashAccountId: input.cashAccountId || ""
  };
  console.log("MONTO GUARDADO:", amountCents);
  await expenseRepository.save(expense);
  await createTransaction({
    ownerId: context.ownerId,
    module: "expenses",
    type: "expense",
    direction: "out",
    amount: expense.amount,
    category: expense.category,
    name: expense.name,
    relatedEntityId: expense.id,
    relatedEntityType: "expense_record",
    metadata: { action: "expense_created", expenseId: expense.id, note: expense.note },
    accountImpact: { cashAccountId: expense.cashAccountId }
  });
};

export const updateExpenseEntity = async (expense: ExpenseRecord, updates: Partial<ExpenseRecord>) =>
  expenseRepository.update(expense, {
    ...updates,
    ...(updates.amount !== undefined
      ? {
          amountCents: toMoneyCents(updates.amount),
    amount: fromMoneyCents(toMoneyCents(updates.amount))
        }
      : {})
  });
export const archiveExpenseEntity = async (expense: ExpenseRecord, state: CollectionsState) => {
  await expenseRepository.archive(expense);
  await Promise.all(
    state.transactions
      .filter((item) => item.relatedEntityId === expense.id || item.metadata["expenseId"] === expense.id)
      .map((transaction) => transactionRepository.archive(transaction))
  );
};

export const createInventoryItemEntity = async (
  context: Context,
  input: { name: string; sku?: string; note?: string; category?: string; costPrice: number | string; salePrice: number | string }
) => {
  const costPriceCents = toMoneyCents(input.costPrice);
  const salePriceCents = toMoneyCents(input.salePrice);
  const item: InventoryItem = {
    id: crypto.randomUUID(),
    ...makeRecordBase(context.ownerId),
    name: input.name,
    sku: input.sku || "",
    note: input.note || "",
    category: input.category || "Inventario",
    costPriceCents,
    salePriceCents,
    costPrice: fromMoneyCents(costPriceCents),
    salePrice: fromMoneyCents(salePriceCents)
  };
  console.log("MONTO GUARDADO:", costPriceCents, salePriceCents);
  await inventoryRepository.save(item);
};

export const addInventoryMovement = async (
  context: Context,
  input: {
    inventoryId: string;
    movementType: "purchased" | "sold" | "lost" | "adjustment";
    quantity: number;
    unitPrice?: number | string;
    cashAccountId?: string;
    note?: string;
  }
) => {
  const item = context.state.inventory.find((record) => record.id === input.inventoryId);
  if (!item) {
    throw new Error("No se encontro el producto.");
  }

  const quantity = Number(input.quantity);
  if (Number.isNaN(quantity) || quantity <= 0) {
    throw new Error("Cantidad inválida");
  }
  const unitPriceCents =
    input.movementType === "sold"
      ? toMoneyCents(input.unitPrice ?? item.salePrice)
      : toMoneyCents(input.unitPrice ?? item.costPrice);
  const financialAmountCents = Math.round(quantity * unitPriceCents);
  const financialAmount = fromMoneyCents(financialAmountCents);

  const direction = input.movementType === "sold" ? "in" : "out";
  const type = input.movementType === "sold" ? "income" : "expense";

  await createTransaction({
    ownerId: context.ownerId,
    module: "inventory",
    type,
    direction,
    amount: financialAmount,
    category:
      input.movementType === "purchased"
        ? "Compra de inventario"
        : input.movementType === "sold"
          ? "Venta de inventario"
          : input.movementType === "lost"
            ? "Pérdida de inventario"
            : "Ajuste de inventario",
    name: item.name,
    relatedEntityId: item.id,
    relatedEntityType: "inventory_item",
    metadata: {
      action: `inventory_${input.movementType}`,
      quantity,
      unitPriceCents,
      unitPrice: fromMoneyCents(unitPriceCents),
      note: input.note || ""
    },
    accountImpact: { cashAccountId: input.cashAccountId || "" }
  });
};

export const updateInventoryEntity = async (item: InventoryItem, updates: Partial<InventoryItem>) =>
  inventoryRepository.update(item, {
    ...updates,
    ...(updates.costPrice !== undefined
      ? {
          costPriceCents: toMoneyCents(updates.costPrice),
          costPrice: fromMoneyCents(toMoneyCents(updates.costPrice))
        }
      : {}),
    ...(updates.salePrice !== undefined
      ? {
          salePriceCents: toMoneyCents(updates.salePrice),
          salePrice: fromMoneyCents(toMoneyCents(updates.salePrice))
        }
      : {})
  });
export const archiveInventoryEntity = async (item: InventoryItem, state: CollectionsState) => {
  await inventoryRepository.archive(item);
  await Promise.all(
    state.transactions
      .filter((transaction) => transaction.relatedEntityId === item.id)
      .map((transaction) => transactionRepository.archive(transaction))
  );
};

export const updateTransactionEntity = async (transaction: Transaction, updates: Partial<Transaction>) =>
  (() => {
    const nextEffectiveAt = updates.effectiveAt ?? transaction.effectiveAt;
    const nextNotes =
      updates.notes ??
      (updates.metadata && "note" in updates.metadata ? String(updates.metadata["note"] || "") : transaction.notes);

    const mergedMetadata =
      updates.metadata !== undefined
        ? {
            ...transaction.metadata,
            ...updates.metadata,
            note: nextNotes
          }
        : {
            ...transaction.metadata,
            note: nextNotes
          };

    const nextAmount =
      updates.amount !== undefined
        ? {
            amountCents: toMoneyCents(updates.amount),
            amount: fromMoneyCents(toMoneyCents(updates.amount))
          }
        : {
            amountCents: transaction.amountCents,
            amount: transaction.amount
          };

    const nextDirection =
      updates.type !== undefined
        ? updates.type === "income"
          ? "in"
          : updates.type === "expense"
            ? "out"
            : "internal"
        : updates.direction ?? transaction.direction;

    const fieldHistory: Transaction["history"] = [];
    if (updates.amount !== undefined && updates.amount !== transaction.amount) {
      fieldHistory.push({ campo: "monto", antes: transaction.amount, despues: nextAmount.amount, fecha: nowIso() });
    }
    if (updates.name !== undefined && updates.name !== transaction.name) {
      fieldHistory.push({ campo: "nombre", antes: transaction.name, despues: updates.name, fecha: nowIso() });
    }
    if (updates.category !== undefined && updates.category !== transaction.category) {
      fieldHistory.push({ campo: "categoria", antes: transaction.category, despues: updates.category, fecha: nowIso() });
    }
    if (updates.type !== undefined && updates.type !== transaction.type) {
      fieldHistory.push({ campo: "tipo", antes: transaction.type, despues: updates.type, fecha: nowIso() });
    }
    if (nextDirection !== transaction.direction) {
      fieldHistory.push({ campo: "direccion", antes: transaction.direction, despues: nextDirection, fecha: nowIso() });
    }
    if (updates.effectiveAt !== undefined && updates.effectiveAt !== transaction.effectiveAt) {
      fieldHistory.push({ campo: "fecha", antes: transaction.day, despues: toTimeIndex(nextEffectiveAt).day, fecha: nowIso() });
    }
    if (nextNotes !== transaction.notes) {
      fieldHistory.push({ campo: "notas", antes: transaction.notes, despues: nextNotes, fecha: nowIso() });
    }

    return transactionRepository.update(transaction, {
      ...updates,
      ...nextAmount,
      direction: nextDirection,
      effectiveAt: nextEffectiveAt,
      ...buildTransactionTimeFields(nextEffectiveAt),
      notes: nextNotes,
      metadata: mergedMetadata,
      history: [...transaction.history, ...fieldHistory],
      changeLog: [...transaction.changeLog, buildChangeLogEntry("transaction_update", transaction, { ...transaction, ...updates, ...nextAmount, effectiveAt: nextEffectiveAt, notes: nextNotes })]
    });
  })();

export const createManualTransaction = async (
  context: Context,
  input: { name: string; amount: number | string; type: "income" | "expense" | "transfer"; category: string; note?: string; effectiveAt?: string }
) => {
  const amountCents = toMoneyCents(requirePositiveAmount(input.amount));
  const effectiveAt = input.effectiveAt || nowIso();
  const payload: Transaction = {
    id: crypto.randomUUID(),
    ...makeRecordBase(context.ownerId),
    module: "transactions",
    type: input.type,
    direction: input.type === "income" ? "in" : input.type === "expense" ? "out" : "internal",
    name: input.name,
    category: input.category,
    amountCents,
    amount: fromMoneyCents(amountCents),
    effectiveAt,
    ...buildTransactionTimeFields(effectiveAt),
    notes: input.note || "",
    history: [],
    metadata: {
      action: "manual_transaction",
      note: input.note || ""
    }
  };
  console.log("REGISTRO:", payload);
  console.log("ORIGEN USUARIO:", true);
  await transactionRepository.save(payload);
};

export const archiveTransactionEntity = async (transaction: Transaction) => transactionRepository.archive(transaction);
