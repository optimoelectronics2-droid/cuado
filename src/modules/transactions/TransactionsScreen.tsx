import { useMemo, useState } from "react";
import { useAppContext } from "../../app/providers/AppProvider";
import { NumberField, SelectField, TextAreaField, TextField } from "../../ui/forms/FormFields";
import { CollapsiblePanel } from "../../ui/layout/CollapsiblePanel";
import { money } from "../../utils/format";
import {
  buildEditorDraft,
  buildTransactionsTimelineTree,
  computeTransactionTotalsByPeriod,
  filterTransactions,
  formatTransactionDateTime,
  formatTransactionHistory,
  formatTransactionSubtitle,
  getOwnTransactions,
  groupTransactions,
  movementCategories,
  summarizeTimelineTree,
  transactionGroupOptions,
  transactionTotalsCards,
  transactionTypeOptions,
  type TransactionEditorDraft,
  type TransactionFilters,
  type TransactionGroupMode
} from "./transactions.service";

const initialFilters: TransactionFilters = {
  query: "",
  type: "",
  category: "",
  dateFrom: "",
  dateTo: ""
};

const initialForm = {
  name: "",
  amount: "",
  type: "income" as "income" | "expense" | "transfer",
  category: movementCategories[0],
  note: "",
  effectiveAt: ""
};

const createQuickRange = (mode: "today" | "week" | "month") => {
  const now = new Date();
  const end = now.toISOString().slice(0, 10);

  if (mode === "today") {
    return { dateFrom: end, dateTo: end };
  }

  if (mode === "week") {
    const start = new Date(now);
    const day = start.getDay() || 7;
    start.setDate(start.getDate() - day + 1);
    return { dateFrom: start.toISOString().slice(0, 10), dateTo: end };
  }

  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  return { dateFrom: start.toISOString().slice(0, 10), dateTo: end };
};

export const TransactionsScreen = () => {
  const { scopedCollections, actions, timeSummary } = useAppContext();
  const [filters, setFilters] = useState<TransactionFilters>(initialFilters);
  const [groupMode, setGroupMode] = useState<TransactionGroupMode>("dia");
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState("");
  const [editingDraft, setEditingDraft] = useState<TransactionEditorDraft | null>(null);
  const [quickRange, setQuickRange] = useState<"all" | "today" | "week" | "month">("all");

  const ownTransactions = useMemo(() => getOwnTransactions(scopedCollections.transactions), [scopedCollections.transactions]);
  const filtered = useMemo(() => filterTransactions(ownTransactions, filters), [ownTransactions, filters]);
  const periodTotals = useMemo(() => computeTransactionTotalsByPeriod(filtered), [filtered]);
  const groups = useMemo(() => groupTransactions(filtered, groupMode), [filtered, groupMode]);
  const timelineTree = useMemo(() => buildTransactionsTimelineTree(filtered), [filtered]);
  const timelineSummary = useMemo(() => summarizeTimelineTree(timelineTree), [timelineTree]);
  const statsCards = useMemo(() => transactionTotalsCards(periodTotals), [periodTotals]);

  const startEditing = (transactionId: string) => {
    const transaction = filtered.find((item) => item.id === transactionId);
    if (!transaction) return;
    setEditingId(transactionId);
    setEditingDraft(buildEditorDraft(transaction));
  };

  const cancelEditing = () => {
    setEditingId("");
    setEditingDraft(null);
  };

  const applyQuickRange = (mode: "all" | "today" | "week" | "month") => {
    setQuickRange(mode);
    if (mode === "all") {
      setFilters((current) => ({ ...current, dateFrom: "", dateTo: "" }));
      return;
    }
    setFilters((current) => ({ ...current, ...createQuickRange(mode) }));
  };

  const archiveTransaction = async (transaction: (typeof filtered)[number]) => {
    await actions.archiveTransaction(transaction);
    if (editingId === transaction.id) {
      cancelEditing();
    }
  };

  const saveEditing = async (transactionId: string) => {
    if (!editingDraft) return;
    const transaction = filtered.find((item) => item.id === transactionId);
    if (!transaction) return;

    await actions.updateTransaction(transaction, {
      name: editingDraft.name,
      amount: Number(editingDraft.amount),
      type: editingDraft.type,
      category: editingDraft.category,
      effectiveAt: `${editingDraft.effectiveAt}T12:00:00.000Z`,
      notes: editingDraft.notes,
      metadata: {
        note: editingDraft.notes
      }
    });

    cancelEditing();
  };

  return (
    <div className="screen-grid">
      <section className="split-grid">
        <CollapsiblePanel title="Registrar movimiento" subtitle={timeSummary.etiqueta}>
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              void actions.createManualTransaction({
                name: form.name,
                amount: form.amount,
                type: form.type,
                category: form.category,
                note: form.note,
                effectiveAt: form.effectiveAt ? `${form.effectiveAt}T12:00:00.000Z` : undefined
              });
              setForm(initialForm);
            }}
          >
            <TextField label="Nombre" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            <NumberField label="Monto" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} required />
            <SelectField label="Tipo" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as "income" | "expense" | "transfer" })}>
              {transactionTypeOptions
                .filter((option) => option.value)
                .map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
            </SelectField>
            <SelectField label="Categoría" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
              {movementCategories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </SelectField>
            <TextField label="Fecha" type="date" value={form.effectiveAt} onChange={(event) => setForm({ ...form, effectiveAt: event.target.value })} />
            <TextAreaField label="Notas" value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} />
            <button className="primary-button" type="submit">
              Guardar movimiento
            </button>
          </form>
        </CollapsiblePanel>

        <CollapsiblePanel title="Filtros y organización" subtitle="Menú de navegación de lista">
          <div className="filter-chip-row">
            <button className={`chip-button ${quickRange === "today" ? "active" : ""}`} type="button" onClick={() => applyQuickRange("today")}>
              Hoy
            </button>
            <button className={`chip-button ${quickRange === "week" ? "active" : ""}`} type="button" onClick={() => applyQuickRange("week")}>
              Semana
            </button>
            <button className={`chip-button ${quickRange === "month" ? "active" : ""}`} type="button" onClick={() => applyQuickRange("month")}>
              Mes
            </button>
            <button className={`chip-button ${quickRange === "all" ? "active" : ""}`} type="button" onClick={() => applyQuickRange("all")}>
              Todo
            </button>
          </div>
          <div className="toolbar-grid">
            <TextField label="Buscar" value={filters.query} onChange={(event) => setFilters({ ...filters, query: event.target.value })} />
            <SelectField label="Tipo" value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value as TransactionFilters["type"] })}>
              {transactionTypeOptions.map((option) => (
                <option key={option.label} value={option.value}>
                  {option.label}
                </option>
              ))}
            </SelectField>
            <TextField label="Categoría" value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value })} />
            <SelectField label="Agrupar por" value={groupMode} onChange={(event) => setGroupMode(event.target.value as TransactionGroupMode)}>
              {transactionGroupOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </SelectField>
          </div>
          <div className="metric-grid">
            {statsCards.map((card) => (
              <article key={card.label} className={`metric-card ${card.tone === "neutral" ? "" : card.tone}`}>
                <span>{card.label}</span>
                <strong>{card.value}</strong>
              </article>
            ))}
          </div>
          <div className="transaction-time-grid">
            <article className="detail-card">
              <strong>Años</strong>
              <span>{timelineSummary.years}</span>
            </article>
            <article className="detail-card">
              <strong>Meses</strong>
              <span>{timelineSummary.months}</span>
            </article>
            <article className="detail-card">
              <strong>Semanas</strong>
              <span>{timelineSummary.weeks}</span>
            </article>
            <article className="detail-card">
              <strong>Días</strong>
              <span>{timelineSummary.days}</span>
            </article>
          </div>
        </CollapsiblePanel>
      </section>

      <section className="panel stack">
        <div className="panel-head">
          <h3>Timeline de movimientos</h3>
          <span className="muted-copy">Editable al instante</span>
        </div>
        {!filtered.length ? <p className="muted-copy">No hay datos registrados aún.</p> : null}
        {groups.map((group) => (
          <section key={group.group} className="transaction-group">
            <div className="transaction-group-head">
              <div>
                <strong>{group.label}</strong>
                <span className="muted-copy">
                  {group.resumen.count} movimientos · ingresos {money(group.resumen.totalIncome)} · gastos {money(group.resumen.totalExpense)}
                </span>
              </div>
              <div className={`record-amount ${group.total >= 0 ? "positive" : "negative"}`}>{money(group.total)}</div>
            </div>

            <div className="transaction-group-body">
              {group.records.map((transaction) => {
                const isEditing = editingId === transaction.id && editingDraft;
                return (
                  <article key={transaction.id} className="transaction-row">
                    {!isEditing ? (
                      <div className="transaction-row-view">
                        <div className="record-copy">
                          <strong>{transaction.name}</strong>
                          <span>{formatTransactionSubtitle(transaction)}</span>
                          <small>{formatTransactionDateTime(transaction)}</small>
                        </div>
                        <div className="record-side">
                          <div className={`record-amount ${transaction.direction === "out" ? "negative" : "positive"}`}>{money(transaction.amount)}</div>
                          <div className="inline-actions">
                            <button className="ghost-button compact" type="button" onClick={() => startEditing(transaction.id)}>
                              Editar
                            </button>
                            <button className="ghost-button compact danger" type="button" onClick={() => void archiveTransaction(transaction)}>
                              Eliminar
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="transaction-inline-editor">
                        <div className="toolbar-grid">
                          <TextField label="Nombre" value={editingDraft.name} onChange={(event) => setEditingDraft({ ...editingDraft, name: event.target.value })} />
                          <NumberField label="Monto" value={editingDraft.amount} onChange={(event) => setEditingDraft({ ...editingDraft, amount: event.target.value })} />
                          <SelectField label="Tipo" value={editingDraft.type} onChange={(event) => setEditingDraft({ ...editingDraft, type: event.target.value as TransactionEditorDraft["type"] })}>
                            {transactionTypeOptions
                              .filter((option) => option.value)
                              .map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                          </SelectField>
                          <TextField label="Categoría" value={editingDraft.category} onChange={(event) => setEditingDraft({ ...editingDraft, category: event.target.value })} />
                          <TextField label="Fecha" type="date" value={editingDraft.effectiveAt} onChange={(event) => setEditingDraft({ ...editingDraft, effectiveAt: event.target.value })} />
                        </div>
                        <TextAreaField label="Notas" value={editingDraft.notes} onChange={(event) => setEditingDraft({ ...editingDraft, notes: event.target.value })} />
                        <div className="inline-actions">
                          <button className="primary-button" type="button" onClick={() => void saveEditing(transaction.id)}>
                            Guardar cambios
                          </button>
                          <button className="ghost-button compact" type="button" onClick={cancelEditing}>
                            Cancelar
                          </button>
                        </div>
                      </div>
                    )}

                    {transaction.history.length ? (
                      <div className="transaction-history">
                        {transaction.history.map((entry, index) => (
                          <small key={`${transaction.id}-history-${index}`}>{formatTransactionHistory(entry)}</small>
                        ))}
                      </div>
                    ) : (
                      <div className="transaction-history">
                        <small>Sin historial de cambios todavía.</small>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </section>
    </div>
  );
};
