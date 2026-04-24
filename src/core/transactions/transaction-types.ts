import type { CajaCuenta, ChangeLogEntry, Cobro, Deuda, Gasto, HistorialMovimiento, InventarioProducto, Movimiento, RecordBase } from "../../entities";

export type RouteId = "dashboard" | "debts" | "receivables" | "transactions" | "inventory" | "cash" | "expenses" | "settings";
export type GroupKey = "category" | "name" | "type" | "day";
export type LedgerTab = "summary" | "movements" | "edit" | "history";
export type EntityType = Movimiento["relatedEntityType"];
export type ModuleId = Movimiento["module"];
export type TransactionDirection = Movimiento["direction"];
export type TransactionType = Movimiento["type"];
export type TransactionAccountImpact = Movimiento["accountImpact"];
export type Transaction = Movimiento;
export type Debt = Deuda;
export type Receivable = Cobro;
export type CashAccount = CajaCuenta;
export type ExpenseRecord = Gasto;
export type InventoryItem = InventarioProducto;
export type TransactionHistoryEntry = HistorialMovimiento;
export type { ChangeLogEntry, RecordBase };

export interface UserProfile extends RecordBase {
  name: string;
  deviceLabel: string;
}

export interface CollectionsState {
  users: UserProfile[];
  debts: Debt[];
  receivables: Receivable[];
  transactions: Transaction[];
  inventory: InventoryItem[];
  cash_accounts: CashAccount[];
  expenses: ExpenseRecord[];
}

export interface SessionSnapshot {
  userId: string;
  unlocked: boolean;
}

export interface NavItem {
  id: RouteId;
  label: string;
  icon: string;
}

export interface SearchResult {
  id: string;
  module: ModuleId;
  title: string;
  subtitle: string;
  amount?: number;
  entityId?: string;
  transactionId?: string;
  route: RouteId;
}

export interface GroupedRows<T> {
  group: string;
  total: number;
  records: T[];
}
