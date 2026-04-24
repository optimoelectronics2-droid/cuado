import { groupByCategory, groupByDay, groupByType } from "../grouping/grouping.service";
import {
  computeCashBalance,
  computeDebtBalance,
  computeInventoryStats,
  computeReceivableBalance,
  relatedTransactions
} from "../calculations/calculations.service";
import type { CashAccount, Debt, ExpenseRecord, InventoryItem, Receivable, Transaction } from "../transactions/transaction-types";

type SupportedEntity = Debt | Receivable | InventoryItem | CashAccount | ExpenseRecord;

const sortByDate = <T extends { effectiveAt?: string; createdAt: string }>(records: T[]) =>
  [...records].sort((a, b) => {
    const left = new Date(a.effectiveAt || a.createdAt).getTime();
    const right = new Date(b.effectiveAt || b.createdAt).getTime();
    return right - left;
  });

export const buildEntityLedger = (
  entity: SupportedEntity,
  transactions: Transaction[],
  kind: "debt" | "receivable" | "inventory" | "cash" | "expense"
) => {
  const ledgerRecords =
    kind === "cash"
      ? transactions.filter((item) => {
          const impact = item.accountImpact || {};
          return impact.cashAccountId === entity.id || impact.fromCashAccountId === entity.id || impact.toCashAccountId === entity.id;
        })
      : kind === "expense"
        ? transactions.filter((item) => item.relatedEntityId === entity.id || item.metadata.expenseId === entity.id)
        : relatedTransactions(transactions, entity.id);

  const ordered = sortByDate(ledgerRecords);

  const summary =
    kind === "debt"
      ? {
          balance: computeDebtBalance(entity as Debt, transactions),
          increases: ordered.filter((item) => item.metadata["action"] === "debt_increase").reduce((sum, item) => sum + item.amount, 0),
          payments: ordered.filter((item) => item.metadata["action"] === "debt_payment").reduce((sum, item) => sum + item.amount, 0)
        }
      : kind === "receivable"
        ? {
            balance: computeReceivableBalance(entity as Receivable, transactions),
            increases: ordered.filter((item) => item.metadata["action"] === "receivable_increase").reduce((sum, item) => sum + item.amount, 0),
            collections: ordered.filter((item) => item.metadata["action"] === "receivable_collection").reduce((sum, item) => sum + item.amount, 0)
          }
        : kind === "inventory"
          ? computeInventoryStats(entity as InventoryItem, transactions)
          : kind === "cash"
            ? { balance: computeCashBalance(entity as CashAccount, transactions) }
            : { balance: (entity as ExpenseRecord).amount };

  return {
    records: ordered,
    groupedByDay: groupByDay(ordered, (item) => item.amount),
    groupedByCategory: groupByCategory(ordered, (item) => item.amount),
    groupedByType: groupByType(ordered, (item) => item.amount),
    summary
  };
};
