import type { RecordBase } from "./common";

export type ModuloId = "debts" | "receivables" | "inventory" | "cash" | "expenses" | "transactions" | "dashboard" | "settings";
export type MovimientoDireccion = "in" | "out" | "internal";
export type MovimientoTipo = "income" | "expense" | "transfer" | "adjustment";
export type MovimientoEntidad = "debt" | "receivable" | "inventory_item" | "cash_account" | "expense_record";
export type HistorialMovimientoCampo = "monto" | "nombre" | "categoria" | "tipo" | "direccion" | "fecha" | "notas";

export interface HistorialMovimiento {
  campo: HistorialMovimientoCampo;
  antes: string | number;
  despues: string | number;
  fecha: string;
}

export interface MovimientoImpactoCuenta {
  cashAccountId?: string;
  fromCashAccountId?: string;
  toCashAccountId?: string;
}

export interface Movimiento extends RecordBase {
  module: ModuloId;
  type: MovimientoTipo;
  direction: MovimientoDireccion;
  category: string;
  name: string;
  amountCents: number;
  amount: number;
  effectiveAt: string;
  year: string;
  month: string;
  week: string;
  day: string;
  notes: string;
  history: HistorialMovimiento[];
  relatedEntityType?: MovimientoEntidad;
  relatedEntityId?: string;
  accountImpact?: MovimientoImpactoCuenta;
  metadata: Record<string, unknown>;
}
