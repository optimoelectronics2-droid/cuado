import type { CollectionsState, SearchResult } from "../transactions/transaction-types";

const matchText = (parts: Array<string | undefined>, query: string) =>
  parts
    .join(" ")
    .toLowerCase()
    .includes(query);

export const searchAllModules = (state: CollectionsState, rawQuery: string): SearchResult[] => {
  const query = rawQuery.trim().toLowerCase();
  if (!query) {
    return [];
  }

  return [
    ...state.debts
      .filter((item) => matchText([item.name, item.category, item.note], query))
      .map((item) => ({
        id: item.id,
        module: "debts" as const,
        title: item.name,
        subtitle: `${item.category} · deuda`,
        route: "debts" as const,
        entityId: item.id,
        amount: item.initialAmount
      })),
    ...state.receivables
      .filter((item) => matchText([item.name, item.category, item.note], query))
      .map((item) => ({
        id: item.id,
        module: "receivables" as const,
        title: item.name,
        subtitle: `${item.category} · cobro`,
        route: "receivables" as const,
        entityId: item.id,
        amount: item.initialAmount
      })),
    ...state.inventory
      .filter((item) => matchText([item.name, item.sku, item.category, item.note], query))
      .map((item) => ({
        id: item.id,
        module: "inventory" as const,
        title: item.name,
        subtitle: `${item.category} · stock`,
        route: "inventory" as const,
        entityId: item.id
      })),
    ...state.cash_accounts
      .filter((item) => matchText([item.name, item.kind, item.note], query))
      .map((item) => ({
        id: item.id,
        module: "cash" as const,
        title: item.name,
        subtitle: `${item.kind} · caja`,
        route: "cash" as const,
        entityId: item.id
      })),
    ...state.expenses
      .filter((item) => matchText([item.name, item.category, item.note], query))
      .map((item) => ({
        id: item.id,
        module: "expenses" as const,
        title: item.name,
        subtitle: `${item.category} · gasto`,
        route: "expenses" as const,
        entityId: item.id,
        amount: item.amount
      })),
    ...state.transactions
      .filter((item) => matchText([item.name, item.category, item.type, String(item.metadata["action"] || "")], query))
      .map((item) => ({
        id: item.id,
        module: "transactions" as const,
        title: item.name,
        subtitle: `${item.category} · ${item.type}`,
        route: "transactions" as const,
        transactionId: item.id,
        entityId: item.relatedEntityId,
        amount: item.amount
      }))
  ].slice(0, 18);
};
