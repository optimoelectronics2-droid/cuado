import type { CollectionsState, NavItem } from "./transactions/transaction-types";

export const appName = "Trifusion";
export const defaultPin = "0987";
export const defaultRoute = "dashboard";

export const collections: Array<keyof CollectionsState> = [
  "users",
  "debts",
  "receivables",
  "transactions",
  "inventory",
  "cash_accounts",
  "expenses"
];

export const navItems: NavItem[] = [
  { id: "dashboard", label: "Inicio", icon: "inicio" },
  { id: "transactions", label: "Movimientos", icon: "movimientos" },
  { id: "debts", label: "Deudas", icon: "deudas" },
  { id: "cash", label: "Caja", icon: "caja" },
  { id: "receivables", label: "Cobros", icon: "cobros" },
  { id: "inventory", label: "Stock", icon: "stock" },
  { id: "expenses", label: "Gastos", icon: "gastos" },
  { id: "settings", label: "Ajustes", icon: "ajustes" }
];

export const primaryNavItems: NavItem[] = navItems.filter((item) => ["dashboard", "transactions", "debts", "cash"].includes(item.id));
export const secondaryNavItems: NavItem[] = navItems.filter((item) => !["dashboard", "transactions", "debts", "cash"].includes(item.id));

export const expenseCategories = ["Mensajeria", "Nomina", "Servicios", "Mercancia", "Combustible", "Retiros", "Operativo", "Ajuste"];
export const inventoryMovementTypes = [
  { value: "purchased", label: "Compra" },
  { value: "sold", label: "Venta" },
  { value: "lost", label: "Perdida" },
  { value: "adjustment", label: "Ajuste" }
] as const;

export const ledgerTabs = [
  { id: "summary", label: "Resumen" },
  { id: "movements", label: "Movimientos" },
  { id: "edit", label: "Editar" },
  { id: "history", label: "Historial" }
] as const;
