import { groupByCategory, groupByName, groupByType } from "../grouping/grouping.service";
import type { CashAccount, CollectionsState, Debt, InventoryItem, Receivable, Transaction } from "../transactions/transaction-types";
import { fromMoneyCents } from "../../utils/format";
import { calcularTotalesMovimientosReales, validarDatosReales } from "../finance/financeEngine";

const sum = <T>(records: T[], picker: (item: T) => number) => records.reduce((total, item) => total + picker(item), 0);
const sumCents = <T>(records: T[], picker: (item: T) => number) => records.reduce((total, item) => total + picker(item), 0);

export const isActiveRecord = <T extends { deleted: boolean }>(record: T) => !record.deleted;

export const getActiveCollections = (state: CollectionsState): CollectionsState => ({
  users: state.users.filter(isActiveRecord),
  debts: state.debts.filter(isActiveRecord),
  receivables: state.receivables.filter(isActiveRecord),
  transactions: state.transactions.filter(isActiveRecord),
  inventory: state.inventory.filter(isActiveRecord),
  cash_accounts: state.cash_accounts.filter(isActiveRecord),
  expenses: state.expenses.filter(isActiveRecord)
});

export const relatedTransactions = (transactions: Transaction[], entityId: string) =>
  transactions.filter((transaction) => transaction.relatedEntityId === entityId);

export const computeDebtBalance = (debt: Debt, transactions: Transaction[]) => {
  const related = relatedTransactions(transactions, debt.id);
  const increases = sum(
    related.filter((item) => item.metadata["action"] === "debt_increase"),
    (item) => fromMoneyCents(item.amountCents)
  );
  const payments = sum(
    related.filter((item) => item.metadata["action"] === "debt_payment"),
    (item) => fromMoneyCents(item.amountCents)
  );
  return fromMoneyCents(debt.initialAmountCents) + increases - payments;
};

export const computeReceivableBalance = (receivable: Receivable, transactions: Transaction[]) => {
  const related = relatedTransactions(transactions, receivable.id);
  const increases = sum(
    related.filter((item) => item.metadata["action"] === "receivable_increase"),
    (item) => fromMoneyCents(item.amountCents)
  );
  const collections = sum(
    related.filter((item) => item.metadata["action"] === "receivable_collection"),
    (item) => fromMoneyCents(item.amountCents)
  );
  return fromMoneyCents(receivable.initialAmountCents) + increases - collections;
};

export const computeCashBalance = (account: CashAccount, transactions: Transaction[]) =>
  transactions.reduce((balance, item) => {
    const impact = item.accountImpact || {};
    if (impact.cashAccountId === account.id) {
      return balance + (item.direction === "out" ? -item.amountCents : item.amountCents);
    }
    if (impact.fromCashAccountId === account.id) {
      return balance - item.amountCents;
    }
    if (impact.toCashAccountId === account.id) {
      return balance + item.amountCents;
    }
    return balance;
  }, account.openingBalanceCents) / 100;

export const computeInventoryStats = (item: InventoryItem, transactions: Transaction[]) => {
  const related = relatedTransactions(transactions, item.id);
  const purchased = sum(
    related.filter((record) => record.metadata["action"] === "inventory_purchased"),
    (record) => Number(record.metadata.quantity || 0)
  );
  const sold = sum(
    related.filter((record) => record.metadata["action"] === "inventory_sold"),
    (record) => Number(record.metadata.quantity || 0)
  );
  const lost = sum(
    related.filter((record) => record.metadata["action"] === "inventory_lost"),
    (record) => Number(record.metadata.quantity || 0)
  );
  const adjusted = sum(
    related.filter((record) => record.metadata["action"] === "inventory_adjustment"),
    (record) => Number(record.metadata.quantity || 0)
  );
  const currentStock = purchased - sold - lost + adjusted;
  const inventoryValue = currentStock * fromMoneyCents(item.costPriceCents);

  return {
    purchased,
    sold,
    lost,
    adjusted,
    currentStock,
    inventoryValue
  };
};

export const computeTransactionTotals = (transactions: Transaction[]) => {
  return calcularTotalesMovimientosReales(transactions);
};

export const computeDashboardSummary = (state: CollectionsState) => {
  const data = getActiveCollections(state);
  const dataValidation = validarDatosReales([
    ...data.debts,
    ...data.receivables,
    ...data.transactions,
    ...data.inventory,
    ...data.cash_accounts,
    ...data.expenses
  ]);
  if (!dataValidation.valido) {
    return {
      mensaje: dataValidation.mensaje,
      totalIncome: 0,
      totalExpense: 0,
      totalLosses: 0,
      balance: 0,
      totalDebts: 0,
      totalReceivables: 0,
      totalCash: 0,
      inventoryValue: 0,
      groupedTransactions: { byCategory: [], byName: [], byType: [] },
      recentActivity: [],
      debtLines: [],
      receivableLines: [],
      cashLines: [],
      inventoryLines: [],
      netWorth: 0
    };
  }
  const totals = computeTransactionTotals(data.transactions);
  const debtLines = data.debts.map((debt) => ({
    ...debt,
    balance: computeDebtBalance(debt, data.transactions)
  }));
  const receivableLines = data.receivables.map((receivable) => ({
    ...receivable,
    balance: computeReceivableBalance(receivable, data.transactions)
  }));
  const cashLines = data.cash_accounts.map((account) => ({
    ...account,
    balance: computeCashBalance(account, data.transactions)
  }));
  const inventoryLines = data.inventory.map((item) => ({
    ...item,
    ...computeInventoryStats(item, data.transactions)
  }));

  return {
    ...totals,
    totalDebts: sum(debtLines, (item) => item.balance),
    totalReceivables: sum(receivableLines, (item) => item.balance),
    totalCash: sum(cashLines, (item) => item.balance),
    inventoryValue: sum(inventoryLines, (item) => item.inventoryValue),
    groupedTransactions: {
      byCategory: groupByCategory(data.transactions, (item) => fromMoneyCents(item.amountCents)),
      byName: groupByName(data.transactions, (item) => fromMoneyCents(item.amountCents)),
      byType: groupByType(data.transactions, (item) => fromMoneyCents(item.amountCents))
    },
    recentActivity: [...data.transactions]
      .sort((a, b) => new Date(b.effectiveAt).getTime() - new Date(a.effectiveAt).getTime())
      .slice(0, 8),
    debtLines,
    receivableLines,
    cashLines,
    inventoryLines,
    netWorth: totals.balance + sum(receivableLines, (item) => item.balance) + sum(cashLines, (item) => item.balance) + sum(inventoryLines, (item) => item.inventoryValue) - sum(debtLines, (item) => item.balance)
  };
};
