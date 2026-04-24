import type { FechaPartes, FiltroTiempo, ResumenTiempo } from "./date.types";

const pad = (value: number) => value.toString().padStart(2, "0");

export const getFechaPartes = (dateValue: string): FechaPartes => {
  const date = new Date(dateValue);
  const year = String(date.getFullYear());
  const month = pad(date.getMonth() + 1);
  const day = `${year}-${month}-${pad(date.getDate())}`;
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
  const diff = Math.floor((date.getTime() - firstDayOfYear.getTime()) / 86400000);
  const weekNumber = Math.ceil((diff + firstDayOfYear.getDay() + 1) / 7);
  return {
    year,
    month,
    week: `semana_${weekNumber}`,
    day
  };
};

export const createInitialTimeFilter = (): FiltroTiempo => {
  const parts = getFechaPartes(new Date().toISOString());
  return {
    nivel: "día",
    year: parts.year,
    month: parts.month,
    week: parts.week,
    day: parts.day
  };
};

export const matchesFiltroTiempo = (value: string, filtro: FiltroTiempo) => {
  const parts = getFechaPartes(value);
  if (parts.year !== filtro.year) return false;
  if (filtro.nivel === "año") return true;
  if (parts.month !== filtro.month) return false;
  if (filtro.nivel === "mes") return true;
  if (parts.week !== filtro.week) return false;
  if (filtro.nivel === "semana") return true;
  return parts.day === filtro.day;
};

export const buildResumenTiempo = (filtro: FiltroTiempo): ResumenTiempo => {
  const etiqueta =
    filtro.nivel === "año"
      ? filtro.year
      : filtro.nivel === "mes"
        ? `${filtro.year}-${filtro.month}`
        : filtro.nivel === "semana"
          ? `${filtro.year} · ${filtro.week}`
          : filtro.day;

  return {
    etiqueta,
    partes: {
      year: filtro.year,
      month: filtro.month,
      week: filtro.week,
      day: filtro.day
    }
  };
};
