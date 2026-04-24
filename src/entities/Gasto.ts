import type { RecordBase } from "./common";

export interface Gasto extends RecordBase {
  name: string;
  note: string;
  category: string;
  amountCents: number;
  amount: number;
  cashAccountId?: string;
}
