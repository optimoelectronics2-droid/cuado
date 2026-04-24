import { computeDebtBalance, computeReceivableBalance } from "../core/calculations/calculations.service";
import { matchesFiltroTiempo } from "../core/date/date.service";
import type { FiltroTiempo } from "../core/date/date.types";
import type { Debt, Receivable, Transaction } from "../core/transactions/transaction-types";

export const construirLineasDeuda = (debts: Debt[], transactions: Transaction[]) =>
  debts.map((debt) => ({
    ...debt,
    balance: computeDebtBalance(debt, transactions),
    historial: transactions.filter((item) => item.relatedEntityId === debt.id)
  }));

export const construirLineasCobro = (receivables: Receivable[], transactions: Transaction[]) =>
  receivables.map((receivable) => ({
    ...receivable,
    balance: computeReceivableBalance(receivable, transactions),
    historial: transactions.filter((item) => item.relatedEntityId === receivable.id)
  }));

export const filtrarHistorialPorTiempo = (transactions: Transaction[], filtro: FiltroTiempo) =>
  transactions.filter((item) => matchesFiltroTiempo(item.effectiveAt, filtro));
