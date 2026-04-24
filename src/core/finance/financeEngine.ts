import { fromMoneyCents } from "../../utils/format";
import type { Transaction } from "../transactions/transaction-types";

export const validarDatosReales = <T>(data: T[] | null | undefined) => {
  if (!data || data.length === 0) {
    return { valido: false, mensaje: "No hay datos disponibles" as const };
  }

  return { valido: true, mensaje: "" as const };
};

export const calcularTotalesMovimientosReales = (movimientos: Transaction[]) => {
  const validation = validarDatosReales(movimientos);
  if (!validation.valido) {
    return {
      mensaje: validation.mensaje,
      totalIncome: 0,
      totalExpense: 0,
      totalLosses: 0,
      balance: 0
    };
  }

  const totalIncomeCents = movimientos.reduce((acc, movimiento) => (movimiento.direction === "in" ? acc + movimiento.amountCents : acc), 0);
  const totalExpenseCents = movimientos.reduce((acc, movimiento) => (movimiento.direction === "out" ? acc + movimiento.amountCents : acc), 0);
  const totalLossesCents = movimientos.reduce(
    (acc, movimiento) => (String(movimiento.metadata["action"] || "").includes("lost") ? acc + movimiento.amountCents : acc),
    0
  );

  return {
    mensaje: "",
    totalIncome: fromMoneyCents(totalIncomeCents),
    totalExpense: fromMoneyCents(totalExpenseCents),
    totalLosses: fromMoneyCents(totalLossesCents),
    balance: fromMoneyCents(totalIncomeCents - totalExpenseCents)
  };
};

export const calcularBalanceMovimientos = (movimientos: Transaction[]) => calcularTotalesMovimientosReales(movimientos).balance;
