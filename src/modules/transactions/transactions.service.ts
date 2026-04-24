import type { GroupedRows, Transaction, TransactionHistoryEntry, TransactionType } from "../../core/transactions/transaction-types";
import { money, toSpanishCategory, toSpanishType } from "../../utils/format";
import { shortDate, shortDateTime } from "../../utils/format";

export type TransactionGroupMode = "dia" | "semana" | "mes" | "categoria";

export type TransactionFilters = {
  query: string;
  type: "" | TransactionType;
  category: string;
  dateFrom: string;
  dateTo: string;
};

export type TransactionEditorDraft = {
  name: string;
  amount: string;
  type: "income" | "expense" | "transfer";
  category: string;
  effectiveAt: string;
  notes: string;
};

type TotalsSummary = {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  count: number;
};

export type TransactionTimelineGroup = GroupedRows<Transaction> & {
  label: string;
  resumen: TotalsSummary;
};

export type TransactionPeriodTotals = {
  overall: TotalsSummary;
  byDay: Record<string, TotalsSummary>;
  byWeek: Record<string, TotalsSummary>;
  byMonth: Record<string, TotalsSummary>;
};

export type TransactionsTimelineTree = Record<
  string,
  {
    meses: Record<
      string,
      {
        semanas: Record<string, { dias: Record<string, Transaction[]> }>;
      }
    >;
  }
>;

export type TransactionsTimelineSummary = {
  years: number;
  months: number;
  weeks: number;
  days: number;
};

const emptyTotals = (): TotalsSummary => ({
  totalIncome: 0,
  totalExpense: 0,
  balance: 0,
  count: 0
});

const accumulateTotals = (summary: TotalsSummary, transaction: Transaction) => {
  const income = transaction.direction === "in" ? transaction.amount : 0;
  const expense = transaction.direction === "out" ? transaction.amount : 0;
  return {
    totalIncome: summary.totalIncome + income,
    totalExpense: summary.totalExpense + expense,
    balance: summary.balance + income - expense,
    count: summary.count + 1
  };
};

const buildTotals = (transactions: Transaction[]): TotalsSummary => transactions.reduce(accumulateTotals, emptyTotals());

const matchesDateRange = (effectiveAt: string, dateFrom: string, dateTo: string) => {
  const current = new Date(effectiveAt).getTime();
  if (dateFrom) {
    const from = new Date(`${dateFrom}T00:00:00`).getTime();
    if (current < from) return false;
  }
  if (dateTo) {
    const to = new Date(`${dateTo}T23:59:59`).getTime();
    if (current > to) return false;
  }
  return true;
};

export const movementCategories = [
  "Ingreso personal",
  "Ingreso negocio",
  "Transporte",
  "Mensajería",
  "Publicidad",
  "Salario",
  "Hogar",
  "Servicios",
  "Alimentación",
  "Transferencia",
  "Otro"
];

export const transactionTypeOptions: Array<{ value: "" | TransactionType; label: string }> = [
  { value: "", label: "Todos" },
  { value: "income", label: "Ingreso" },
  { value: "expense", label: "Gasto" },
  { value: "transfer", label: "Transferencia" }
];

export const transactionGroupOptions: Array<{ value: TransactionGroupMode; label: string }> = [
  { value: "dia", label: "Día" },
  { value: "semana", label: "Semana" },
  { value: "mes", label: "Mes" },
  { value: "categoria", label: "Categoría" }
];

export const getOwnTransactions = (transactions: Transaction[]) => transactions.filter((item) => item.module === "transactions");

export const filterTransactions = (transactions: Transaction[], filters: TransactionFilters) =>
  transactions.filter((item) => {
    const searchable = [item.name, item.category, item.type, item.direction, item.notes, item.day, item.week, item.month].join(" ").toLowerCase();
    const queryMatch = !filters.query || searchable.includes(filters.query.toLowerCase());
    const typeMatch = !filters.type || item.type === filters.type;
    const categoryMatch = !filters.category || item.category.toLowerCase().includes(filters.category.toLowerCase());
    const dateMatch = matchesDateRange(item.effectiveAt, filters.dateFrom, filters.dateTo);
    return queryMatch && typeMatch && categoryMatch && dateMatch;
  });

export const computeTransactionTotalsByPeriod = (transactions: Transaction[]): TransactionPeriodTotals => {
  if (!transactions.length) {
    return { overall: emptyTotals(), byDay: {}, byWeek: {}, byMonth: {} };
  }

  return transactions.reduce<TransactionPeriodTotals>(
    (acc, transaction) => {
      acc.overall = accumulateTotals(acc.overall, transaction);
      acc.byDay[transaction.day] = accumulateTotals(acc.byDay[transaction.day] || emptyTotals(), transaction);
      acc.byWeek[transaction.week] = accumulateTotals(acc.byWeek[transaction.week] || emptyTotals(), transaction);
      acc.byMonth[transaction.month] = accumulateTotals(acc.byMonth[transaction.month] || emptyTotals(), transaction);
      return acc;
    },
    { overall: emptyTotals(), byDay: {}, byWeek: {}, byMonth: {} }
  );
};

export const buildTransactionsTimelineTree = (transactions: Transaction[]): TransactionsTimelineTree =>
  transactions.reduce<TransactionsTimelineTree>((acc, transaction) => {
    if (!acc[transaction.year]) {
      acc[transaction.year] = { meses: {} };
    }
    if (!acc[transaction.year].meses[transaction.month]) {
      acc[transaction.year].meses[transaction.month] = { semanas: {} };
    }
    if (!acc[transaction.year].meses[transaction.month].semanas[transaction.week]) {
      acc[transaction.year].meses[transaction.month].semanas[transaction.week] = { dias: {} };
    }
    if (!acc[transaction.year].meses[transaction.month].semanas[transaction.week].dias[transaction.day]) {
      acc[transaction.year].meses[transaction.month].semanas[transaction.week].dias[transaction.day] = [];
    }
    acc[transaction.year].meses[transaction.month].semanas[transaction.week].dias[transaction.day].push(transaction);
    return acc;
  }, {});

export const summarizeTimelineTree = (tree: TransactionsTimelineTree): TransactionsTimelineSummary => {
  const years = Object.keys(tree).length;
  const months = Object.values(tree).reduce((sum, yearNode) => sum + Object.keys(yearNode.meses).length, 0);
  const weeks = Object.values(tree).reduce(
    (sum, yearNode) =>
      sum +
      Object.values(yearNode.meses).reduce((monthSum, monthNode) => monthSum + Object.keys(monthNode.semanas).length, 0),
    0
  );
  const days = Object.values(tree).reduce(
    (sum, yearNode) =>
      sum +
      Object.values(yearNode.meses).reduce(
        (monthSum, monthNode) =>
          monthSum +
          Object.values(monthNode.semanas).reduce((weekSum, weekNode) => weekSum + Object.keys(weekNode.dias).length, 0),
        0
      ),
    0
  );

  return { years, months, weeks, days };
};

const buildGroupLabel = (mode: TransactionGroupMode, group: string, records: Transaction[]) => {
  if (mode === "dia") return shortDate(group);
  if (mode === "semana") {
    const [year, week] = group.split("-");
    return `${year} · ${week.replace("_", " ")}`;
  }
  if (mode === "mes") {
    const [year, month] = group.split("-");
    return `${year} · mes ${month}`;
  }
  return toSpanishCategory(group);
};

const getGroupValue = (mode: TransactionGroupMode, transaction: Transaction) => {
  if (mode === "dia") return transaction.day;
  if (mode === "semana") return `${transaction.year}-${transaction.week}`;
  if (mode === "mes") return `${transaction.year}-${transaction.month}`;
  return transaction.category;
};

export const groupTransactions = (transactions: Transaction[], mode: TransactionGroupMode): TransactionTimelineGroup[] => {
  if (!transactions.length) {
    return [];
  }

  const groups = transactions.reduce<Record<string, Transaction[]>>((acc, transaction) => {
    const key = getGroupValue(mode, transaction);
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(transaction);
    return acc;
  }, {});

  return Object.entries(groups)
    .map(([group, records]) => {
      const ordered = [...records].sort((a, b) => new Date(b.effectiveAt).getTime() - new Date(a.effectiveAt).getTime());
      const positive = ordered.filter((item) => item.direction === "in").reduce((sum, item) => sum + item.amount, 0);
      const negative = ordered.filter((item) => item.direction === "out").reduce((sum, item) => sum + item.amount, 0);
      return {
        group,
        label: buildGroupLabel(mode, group, ordered),
        records: ordered,
        total: positive - negative,
        resumen: buildTotals(ordered)
      };
    })
    .sort((a, b) => {
      const first = a.records[0]?.effectiveAt || "";
      const second = b.records[0]?.effectiveAt || "";
      return new Date(second).getTime() - new Date(first).getTime();
    });
};

export const buildEditorDraft = (transaction: Transaction): TransactionEditorDraft => ({
  name: transaction.name,
  amount: String(transaction.amount),
  type: transaction.type === "adjustment" ? "expense" : transaction.type === "transfer" ? "transfer" : transaction.type,
  category: transaction.category,
  effectiveAt: transaction.day,
  notes: transaction.notes
});

export const formatTransactionSubtitle = (transaction: Transaction) =>
  `${toSpanishType(transaction.type)} · ${toSpanishCategory(transaction.category)} · ${transaction.notes || "Sin notas"}`;

export const formatTransactionDateTime = (transaction: Transaction) => shortDateTime(transaction.effectiveAt);

export const formatTransactionHistory = (entry: TransactionHistoryEntry) =>
  `${entry.campo}: ${String(entry.antes)} -> ${String(entry.despues)} · ${shortDateTime(entry.fecha)}`;

export const transactionTotalsCards = (periodTotals: TransactionPeriodTotals) => [
  { label: "Ingresos", value: money(periodTotals.overall.totalIncome), tone: "positive" as const },
  { label: "Gastos", value: money(periodTotals.overall.totalExpense), tone: "negative" as const },
  { label: "Balance", value: money(periodTotals.overall.balance), tone: periodTotals.overall.balance >= 0 ? ("positive" as const) : ("negative" as const) },
  { label: "Movimientos", value: String(periodTotals.overall.count), tone: "neutral" as const }
];
