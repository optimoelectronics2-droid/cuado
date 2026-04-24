import { computeTransactionTotals } from "../core/calculations/calculations.service";
import { matchesFiltroTiempo } from "../core/date/date.service";
import type { FiltroTiempo } from "../core/date/date.types";
import type { Transaction } from "../core/transactions/transaction-types";

export const filtrarMovimientosPorTiempo = (movimientos: Transaction[], filtro: FiltroTiempo) =>
  movimientos.filter((movimiento) => matchesFiltroTiempo(movimiento.effectiveAt, filtro));

export const calcularResumenMovimientos = (movimientos: Transaction[]) => computeTransactionTotals(movimientos);
