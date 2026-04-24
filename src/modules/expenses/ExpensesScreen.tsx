import { useState } from "react";
import { expenseCategories } from "../../core/constants";
import { useAppContext } from "../../app/providers/AppProvider";
import { GroupBlock } from "../../ui/cards/GroupBlock";
import { RecordCard } from "../../ui/cards/RecordCard";
import { NumberField, SelectField, TextAreaField, TextField } from "../../ui/forms/FormFields";
import { groupByCategory } from "../../core/grouping/grouping.service";
import { CollapsiblePanel } from "../../ui/layout/CollapsiblePanel";

export const ExpensesScreen = () => {
  const { activeData, scopedCollections, actions, openEntity, timeSummary } = useAppContext();
  const [form, setForm] = useState({ name: "", amount: "", category: expenseCategories[0], note: "", cashAccountId: "" });

  return (
    <div className="screen-grid">
      <section className="split-grid">
        <CollapsiblePanel title="Registrar gasto" subtitle="Formulario desplegable">
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              void actions.createExpense({
                name: form.name,
                amount: form.amount,
                category: form.category,
                note: form.note,
                cashAccountId: form.cashAccountId
              });
              setForm({ name: "", amount: "", category: expenseCategories[0], note: "", cashAccountId: "" });
            }}
          >
            <TextField label="Nombre" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            <NumberField label="Monto" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} required />
            <SelectField label="Categoria" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
              {expenseCategories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </SelectField>
            <SelectField label="Caja" value={form.cashAccountId} onChange={(event) => setForm({ ...form, cashAccountId: event.target.value })}>
              <option value="">Sin caja</option>
              {activeData.cash_accounts.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </SelectField>
            <TextAreaField label="Nota" value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} />
            <button className="primary-button" type="submit">
              Guardar gasto
            </button>
          </form>
        </CollapsiblePanel>

        <section className="panel stack">
          <div className="panel-head">
            <h3>Totales por categoria</h3>
            <span className="muted-copy">{timeSummary.etiqueta}</span>
          </div>
          <div className="metric-grid">
            <article className="metric-card negative">
              <span>Gastos del período</span>
              <strong>{scopedCollections.expenses.length}</strong>
            </article>
            <article className="metric-card negative">
              <span>Total de gastos</span>
              <strong>{activeData.expenses.reduce((sum, item) => sum + item.amount, 0).toLocaleString("es-DO", { style: "currency", currency: "DOP" })}</strong>
            </article>
          </div>
          {groupByCategory(scopedCollections.expenses, (item) => item.amount).map((group) => (
            <GroupBlock key={group.group} title={group.group} total={group.total}>
              {group.records.map((item) => (
                <RecordCard
                  key={item.id}
                  title={item.name}
                  subtitle={item.note || "Gasto operativo"}
                  amount={item.amount}
                  amountTone="negative"
                  onOpen={() => openEntity("expenses", item.id)}
                  actions={
                    <div className="inline-actions" onClick={(event) => event.stopPropagation()}>
                      <button className="ghost-button compact" type="button" onClick={() => openEntity("expenses", item.id, "edit")}>
                        Ver
                      </button>
                      <button className="ghost-button compact danger" type="button" onClick={() => void actions.archiveExpense(item)}>
                        Archivar
                      </button>
                    </div>
                  }
                />
              ))}
            </GroupBlock>
          ))}
        </section>
      </section>
    </div>
  );
};
