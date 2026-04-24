import type { ArbolRegistros, RegistroDiario } from "../entities";
import type { CollectionsState } from "../core/transactions/transaction-types";
import { getFechaPartes } from "../core/date/date.service";

const createRegistroDiario = (fecha: string): RegistroDiario => ({
  fecha,
  movimientos: [],
  deudas: [],
  gastos: [],
  cobros: [],
  stock: [],
  caja: []
});

export const construirArbolRegistros = (state: CollectionsState): ArbolRegistros => {
  const tree: ArbolRegistros = { años: {} };

  const ensureDay = (dateValue: string) => {
    const parts = getFechaPartes(dateValue);
    tree.años[parts.year] ||= { id: parts.year, meses: {} };
    tree.años[parts.year].meses[parts.month] ||= { id: parts.month, semanas: {} };
    tree.años[parts.year].meses[parts.month].semanas[parts.week] ||= { id: parts.week, dias: {} };
    tree.años[parts.year].meses[parts.month].semanas[parts.week].dias[parts.day] ||= createRegistroDiario(parts.day);
    return tree.años[parts.year].meses[parts.month].semanas[parts.week].dias[parts.day];
  };

  state.transactions.forEach((movimiento) => {
    ensureDay(movimiento.effectiveAt).movimientos.push(movimiento.id);
  });
  state.debts.forEach((deuda) => {
    ensureDay(deuda.createdAt).deudas.push(deuda.id);
  });
  state.receivables.forEach((cobro) => {
    ensureDay(cobro.createdAt).cobros.push(cobro.id);
  });
  state.expenses.forEach((gasto) => {
    ensureDay(gasto.createdAt).gastos.push(gasto.id);
  });
  state.inventory.forEach((producto) => {
    ensureDay(producto.createdAt).stock.push(producto.id);
  });
  state.cash_accounts.forEach((cuenta) => {
    ensureDay(cuenta.createdAt).caja.push(cuenta.id);
  });

  return tree;
};
