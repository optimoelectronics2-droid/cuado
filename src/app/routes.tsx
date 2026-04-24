import type { RouteId } from "../core/transactions/transaction-types";

export const isRouteId = (value: string): value is RouteId =>
  ["dashboard", "debts", "receivables", "transactions", "inventory", "cash", "expenses", "settings"].includes(value);
