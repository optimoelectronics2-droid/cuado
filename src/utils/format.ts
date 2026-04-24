const normalizeMoneyInput = (value: string | number | null | undefined) => {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) {
      throw new Error("Monto inválido");
    }
    return trimmed.replace(/,/g, ".");
  }

  if (value === null || value === undefined) {
    throw new Error("Monto inválido");
  }

  return value;
};

export const toMoneyCents = (value: string | number | null | undefined) => {
  const amount = Number(normalizeMoneyInput(value));
  if (Number.isNaN(amount) || !Number.isFinite(amount)) {
    throw new Error("Monto inválido");
  }
  return Math.round(amount * 100);
};

export const fromMoneyCents = (value: number | null | undefined) => Number(value || 0) / 100;
export const toMoneyAmount = (value: string | number | null | undefined) => fromMoneyCents(toMoneyCents(value));
export const isPositiveMoneyAmount = (value: string | number | null | undefined) => toMoneyCents(value) > 0;

export const money = (value: number) =>
  new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number(value || 0));

export const moneyFromCents = (value: number | null | undefined) => money(fromMoneyCents(value));

export const shortDateTime = (value: string) =>
  new Intl.DateTimeFormat("es-DO", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));

export const shortDate = (value: string) =>
  new Intl.DateTimeFormat("es-DO", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(new Date(value));

const actionMap: Record<string, string> = {
  debt_created: "Deuda inicial",
  debt_payment: "Abono a deuda",
  debt_increase: "Aumento de deuda",
  receivable_created: "Cuenta por cobrar inicial",
  receivable_collection: "Cobro recibido",
  receivable_increase: "Aumento por cobrar",
  inventory_purchased: "Compra de inventario",
  inventory_sold: "Venta de inventario",
  inventory_lost: "Pérdida de inventario",
  inventory_adjustment: "Ajuste de inventario",
  cash_movement: "Movimiento de caja",
  cash_transfer: "Transferencia entre cajas",
  expense_created: "Gasto registrado",
  manual_transaction: "Movimiento manual"
};

const categoryMap: Record<string, string> = {
  "Debt opening": "Deuda inicial",
  "Debt payment": "Abono a deuda",
  "Debt increase": "Aumento de deuda",
  "Receivable opening": "Cobro inicial",
  "Receivable collection": "Cobro recibido",
  "Receivable increase": "Aumento por cobrar",
  "Inventory purchase": "Compra de inventario",
  "Inventory sale": "Venta de inventario",
  "Inventory loss": "Pérdida de inventario",
  "Inventory adjustment": "Ajuste de inventario",
  Transfer: "Transferencia",
  General: "General",
  Caja: "Caja",
  "Deuda inicial": "Deuda inicial",
  "Abono a deuda": "Abono a deuda",
  "Aumento de deuda": "Aumento de deuda",
  "Cobro inicial": "Cobro inicial",
  "Cobro recibido": "Cobro recibido",
  "Aumento por cobrar": "Aumento por cobrar",
  "Compra de inventario": "Compra de inventario",
  "Venta de inventario": "Venta de inventario",
  "Pérdida de inventario": "Pérdida de inventario",
  "Ajuste de inventario": "Ajuste de inventario",
  "Movimiento manual": "Movimiento manual"
};

const typeMap: Record<string, string> = {
  income: "Ingreso",
  expense: "Gasto",
  transfer: "Transferencia",
  adjustment: "Ajuste",
  in: "Entrada",
  out: "Salida",
  internal: "Interno"
};

export const toSpanishAction = (value: string) => actionMap[value] || value;
export const toSpanishCategory = (value: string) => categoryMap[value] || value;
export const toSpanishType = (value: string) => typeMap[value] || value;
