import type { RecordBase } from "./common";

export interface Cobro extends RecordBase {
  name: string;
  note: string;
  initialAmountCents: number;
  initialAmount: number;
  category: string;
  cashAccountId?: string;
}
