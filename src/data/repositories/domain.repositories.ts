import type { CashAccount, Debt, ExpenseRecord, InventoryItem, Receivable, Transaction, UserProfile } from "../../core/transactions/transaction-types";
import { archiveEntityRecord, deleteEntityRecord, saveEntityRecord, updateEntityRecord } from "./base.repository";

export const usersRepository = {
  save: (payload: UserProfile) => saveEntityRecord("users", payload)
};

export const debtRepository = {
  save: (payload: Debt) => saveEntityRecord("debts", payload),
  update: (previous: Debt, updates: Partial<Debt>) => updateEntityRecord("debts", previous, updates),
  archive: (previous: Debt) => archiveEntityRecord("debts", previous),
  delete: (previous: Debt) => deleteEntityRecord("debts", previous)
};

export const receivableRepository = {
  save: (payload: Receivable) => saveEntityRecord("receivables", payload),
  update: (previous: Receivable, updates: Partial<Receivable>) => updateEntityRecord("receivables", previous, updates),
  archive: (previous: Receivable) => archiveEntityRecord("receivables", previous),
  delete: (previous: Receivable) => deleteEntityRecord("receivables", previous)
};

export const transactionRepository = {
  save: (payload: Transaction) => saveEntityRecord("transactions", payload),
  update: (previous: Transaction, updates: Partial<Transaction>) => updateEntityRecord("transactions", previous, updates),
  archive: (previous: Transaction) => archiveEntityRecord("transactions", previous),
  delete: (previous: Transaction) => deleteEntityRecord("transactions", previous)
};

export const inventoryRepository = {
  save: (payload: InventoryItem) => saveEntityRecord("inventory", payload),
  update: (previous: InventoryItem, updates: Partial<InventoryItem>) => updateEntityRecord("inventory", previous, updates),
  archive: (previous: InventoryItem) => archiveEntityRecord("inventory", previous),
  delete: (previous: InventoryItem) => deleteEntityRecord("inventory", previous)
};

export const cashRepository = {
  save: (payload: CashAccount) => saveEntityRecord("cash_accounts", payload),
  update: (previous: CashAccount, updates: Partial<CashAccount>) => updateEntityRecord("cash_accounts", previous, updates),
  archive: (previous: CashAccount) => archiveEntityRecord("cash_accounts", previous),
  delete: (previous: CashAccount) => deleteEntityRecord("cash_accounts", previous)
};

export const expenseRepository = {
  save: (payload: ExpenseRecord) => saveEntityRecord("expenses", payload),
  update: (previous: ExpenseRecord, updates: Partial<ExpenseRecord>) => updateEntityRecord("expenses", previous, updates),
  archive: (previous: ExpenseRecord) => archiveEntityRecord("expenses", previous),
  delete: (previous: ExpenseRecord) => deleteEntityRecord("expenses", previous)
};
