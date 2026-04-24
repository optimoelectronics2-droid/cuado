export interface RegistroDiario {
  fecha: string;
  movimientos: string[];
  deudas: string[];
  gastos: string[];
  cobros: string[];
  stock: string[];
  caja: string[];
}

export interface SemanaRegistro {
  id: string;
  dias: Record<string, RegistroDiario>;
}

export interface MesRegistro {
  id: string;
  semanas: Record<string, SemanaRegistro>;
}

export interface AnioRegistro {
  id: string;
  meses: Record<string, MesRegistro>;
}

export interface ArbolRegistros {
  años: Record<string, AnioRegistro>;
}
