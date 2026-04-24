import type { ArbolRegistros } from "../../entities";

export type NivelTiempo = "año" | "mes" | "semana" | "día";

export interface FiltroTiempo {
  nivel: NivelTiempo;
  year: string;
  month: string;
  week: string;
  day: string;
}

export interface FechaPartes {
  year: string;
  month: string;
  week: string;
  day: string;
}

export interface ResumenTiempo {
  etiqueta: string;
  partes: FechaPartes;
}

export interface RegistroTemporal extends ArbolRegistros {}
