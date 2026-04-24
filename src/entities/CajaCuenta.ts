import type { RecordBase } from "./common";

export interface CajaCuenta extends RecordBase {
  name: string;
  note: string;
  kind: string;
  openingBalanceCents: number;
  openingBalance: number;
}
