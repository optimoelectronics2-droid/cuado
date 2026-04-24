import type { RecordBase } from "./common";

export interface Deuda extends RecordBase {
  name: string;
  note: string;
  initialAmountCents: number;
  initialAmount: number;
  category: string;
  cashAccountId?: string;
}
