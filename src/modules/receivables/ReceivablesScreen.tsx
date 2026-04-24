import { useState } from "react";
import { useAppContext } from "../../app/providers/AppProvider";
import { GroupBlock } from "../../ui/cards/GroupBlock";
import { RecordCard } from "../../ui/cards/RecordCard";
import { NumberField, SelectField, TextAreaField, TextField } from "../../ui/forms/FormFields";
import { CollapsiblePanel } from "../../ui/layout/CollapsiblePanel";
import { groupByName } from "../../core/grouping/grouping.service";
import { computeReceivableBalance } from "../../core/calculations/calculations.service";
import { money } from "../../utils/format";

export const ReceivablesScreen = () => {
  const { activeData, scopedCollections, actions, openEntity, timeSummary } = useAppContext();
  const [createForm, setCreateForm] = useState({ name: "", initialAmount: "", note: "", category: "General", cashAccountId: "" });
  const [moveForm, setMoveForm] = useState({ receivableId: "", amount: "", action: "receivable_collection" as "receivable_collection" | "receivable_increase", cashAccountId: "", note: "" });

  const receivableLines = activeData.receivables.map((item) => ({
    ...item,
    balance: computeReceivableBalance(item, activeData.transactions)
  }));

  return (
    <div className="screen-grid">
      <section className="split-grid">
        <CollapsiblePanel title="Registrar cobro" subtitle="Formulario desplegable">
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              void actions.createReceivable({ ...createForm, initialAmount: createForm.initialAmount });
              setCreateForm({ name: "", initialAmount: "", note: "", category: "General", cashAccountId: "" });
            }}
          >
            <TextField label="Nombre" value={createForm.name} onChange={(event) => setCreateForm({ ...createForm, name: event.target.value })} required />
            <NumberField label="Monto inicial" value={createForm.initialAmount} onChange={(event) => setCreateForm({ ...createForm, initialAmount: event.target.value })} required />
            <TextField label="Categoria" value={createForm.category} onChange={(event) => setCreateForm({ ...createForm, category: event.target.value })} />
            <TextAreaField label="Nota" value={createForm.note} onChange={(event) => setCreateForm({ ...createForm, note: event.target.value })} />
            <button className="primary-button" type="submit">
              Guardar cobro
            </button>
          </form>
        </CollapsiblePanel>

        <CollapsiblePanel title="Registrar movimiento" subtitle="Formulario desplegable">
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              void actions.addReceivableMovement({
                receivableId: moveForm.receivableId,
                amount: moveForm.amount,
                action: moveForm.action,
                cashAccountId: moveForm.cashAccountId,
                note: moveForm.note
              });
              setMoveForm({ receivableId: "", amount: "", action: "receivable_collection", cashAccountId: "", note: "" });
            }}
          >
            <SelectField label="Cuenta" value={moveForm.receivableId} onChange={(event) => setMoveForm({ ...moveForm, receivableId: event.target.value })}>
              <option value="">Selecciona cuenta</option>
              {receivableLines.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </SelectField>
            <SelectField label="Movimiento" value={moveForm.action} onChange={(event) => setMoveForm({ ...moveForm, action: event.target.value as "receivable_collection" | "receivable_increase" })}>
              <option value="receivable_collection">Cobro</option>
              <option value="receivable_increase">Aumento</option>
            </SelectField>
            <NumberField label="Monto" value={moveForm.amount} onChange={(event) => setMoveForm({ ...moveForm, amount: event.target.value })} required />
            <TextAreaField label="Detalle" value={moveForm.note} onChange={(event) => setMoveForm({ ...moveForm, note: event.target.value })} />
            <button className="primary-button" type="submit">
              Registrar
            </button>
          </form>
        </CollapsiblePanel>
      </section>

      <section className="panel stack">
        <div className="panel-head">
          <h3>Cuentas organizadas</h3>
          <span className="muted-copy">Período visible: {timeSummary.etiqueta}</span>
        </div>
        <div className="metric-grid">
          <article className="metric-card positive">
            <span>Cobros creados en período</span>
            <strong>{scopedCollections.receivables.length}</strong>
          </article>
          <article className="metric-card positive">
            <span>Total por cobrar</span>
            <strong>{money(receivableLines.reduce((sum, item) => sum + item.balance, 0))}</strong>
          </article>
        </div>
        {groupByName(receivableLines, (item) => item.balance).map((group) => (
          <GroupBlock key={group.group} title={group.group} total={group.total}>
            {group.records.map((item) => (
              <RecordCard
                key={item.id}
                title={item.name}
                subtitle={`${item.category} · por cobrar`}
                amount={item.balance}
                amountTone="positive"
                onOpen={() => openEntity("receivables", item.id)}
                actions={
                  <div className="inline-actions" onClick={(event) => event.stopPropagation()}>
                    <button className="ghost-button compact" type="button" onClick={() => openEntity("receivables", item.id, "edit")}>
                      Ver
                    </button>
                    <button className="ghost-button compact danger" type="button" onClick={() => void actions.archiveReceivable(item)}>
                      Archivar
                    </button>
                  </div>
                }
              />
            ))}
          </GroupBlock>
        ))}
      </section>
    </div>
  );
};
