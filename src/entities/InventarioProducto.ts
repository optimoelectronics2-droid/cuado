import type { RecordBase } from "./common";

export interface InventarioProducto extends RecordBase {
  name: string;
  sku: string;
  note: string;
  category: string;
  costPriceCents: number;
  salePriceCents: number;
  costPrice: number;
  salePrice: number;
}
