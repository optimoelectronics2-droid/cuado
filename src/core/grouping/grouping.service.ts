import { toDayKey } from "../../utils/dates";
import type { GroupKey, GroupedRows } from "../transactions/transaction-types";

const safeNumber = (value: unknown) => Number(value || 0);

type Groupable = {
  name?: string;
  category?: string;
  type?: string;
  amount?: number;
  effectiveAt?: string;
  createdAt?: string;
  updatedAt?: string;
};

const getBucketValue = <T extends Groupable>(item: T, key: GroupKey) => {
  if (key === "day") {
    const stamp = String(item.effectiveAt || item.createdAt || item.updatedAt || "");
    return stamp ? toDayKey(stamp) : "Sin fecha";
  }
  return String(item[key] || "Sin definir");
};

export const groupRecords = <T extends Groupable>(
  records: T[],
  key: GroupKey,
  amountPicker: (item: T) => number = (item) => safeNumber(item.amount)
): GroupedRows<T>[] =>
  Object.entries(
    records.reduce<Record<string, T[]>>((acc, item) => {
      const bucket = getBucketValue(item, key);
      if (!acc[bucket]) {
        acc[bucket] = [];
      }
      acc[bucket].push(item);
      return acc;
    }, {})
  )
    .map(([group, bucketRecords]) => ({
      group,
      records: bucketRecords,
      total: bucketRecords.reduce((sum, item) => sum + safeNumber(amountPicker(item)), 0)
    }))
    .sort((a, b) => b.total - a.total);

export const groupByCategory = <T extends Groupable>(records: T[], amountPicker?: (item: T) => number) =>
  groupRecords(records, "category", amountPicker);

export const groupByName = <T extends Groupable>(records: T[], amountPicker?: (item: T) => number) =>
  groupRecords(records, "name", amountPicker);

export const groupByType = <T extends Groupable>(records: T[], amountPicker?: (item: T) => number) =>
  groupRecords(records, "type", amountPicker);

export const groupByDay = <T extends Groupable>(records: T[], amountPicker?: (item: T) => number) =>
  groupRecords(records, "day", amountPicker);
