import { useState } from "react";
import { useAppContext } from "../../app/providers/AppProvider";
import { GroupBlock } from "../../ui/cards/GroupBlock";
import { RecordCard } from "../../ui/cards/RecordCard";
import { NumberField, SelectField, TextAreaField, TextField } from "../../ui/forms/FormFields";
import { CollapsiblePanel } from "../../ui/layout/CollapsiblePanel";
import { groupByName } from "../../core/grouping/grouping.service";
import { computeDebtBalance } from "../../core/calculations/calculations.service";
import { money } from "../../utils/format";

export const DebtsScreen = () => {
  const { activeData, scopedCollections, actions, openEntity, timeSummary } = useAppContext();
  const [createForm, setCreateForm] = useState({ name: "", initialAmount: "", note: "", category: "General", cashAccountId: "" });
  const [moveForm, setMoveForm] = useState({ debtId: "", amount: "", action: "debt_payment" as "debt_payment" | "debt_increase", cashAccountId: "", note: "" });

  const debtLines = activeData.debts.map((debt) => ({
    ...debt,
    balance: computeDebtBalance(debt, activeData.transactions)
  }));
  const debtPeriodLines = scopedCollections.debts.map((debt) => ({
    ...debt,
    balance: computeDebtBalance(debt, activeData.transactions)
  }));
  const groups = groupByName(debtLines, (item) => item.balance);

  return (
    <div className="screen-grid">
      <section className="split-grid">
        <CollapsiblePanel title="Registrar deuda" subtitle="Formulario desplegable" defaultOpen={false}>
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              void actions.createDebt({ ...createForm, initialAmount: createForm.initialAmount });
              setCreateForm({ name: "", initialAmount: "", note: "", category: "General", cashAccountId: "" });
            }}
          >
            <TextField label="Nombre del deudor" value={createForm.name} onChange={(event) => setCreateForm({ ...createForm, name: event.target.value })} required />
            <NumberField label="Monto inicial" value={createForm.initialAmount} onChange={(event) => setCreateForm({ ...createForm, initialAmount: event.target.value })} required />
            <TextField label="Categoria" value={createForm.category} onChange={(event) => setCreateForm({ ...createForm, category: event.target.value })} />
            <SelectField label="Caja relacionada" value={createForm.cashAccountId} onChange={(event) => setCreateForm({ ...createForm, cashAccountId: event.target.value })}>
              <option value="">Sin caja</option>
              {activeData.cash_accounts.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </SelectField>
            <TextAreaField label="Nota" value={createForm.note} onChange={(event) => setCreateForm({ ...createForm, note: event.target.value })} />
            <button className="primary-button" type="submit">
              Guardar deuda
            </button>
          </form>
        </CollapsiblePanel>

        <CollapsiblePanel title="Registrar abono o aumento" subtitle="Formulario desplegable" defaultOpen={false}>
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              void actions.addDebtMovement({
                debtId: moveForm.debtId,
                amount: moveForm.amount,
                action: moveForm.action,
                cashAccountId: moveForm.cashAccountId,
                note: moveForm.note
              });
              setMoveForm({ debtId: "", amount: "", action: "debt_payment", cashAccountId: "", note: "" });
            }}
          >
            <SelectField label="Deuda" value={moveForm.debtId} onChange={(event) => setMoveForm({ ...moveForm, debtId: event.target.value })}>
              <option value="">Selecciona deuda</option>
              {debtLines.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </SelectField>
            <SelectField label="Movimiento" value={moveForm.action} onChange={(event) => setMoveForm({ ...moveForm, action: event.target.value as "debt_payment" | "debt_increase" })}>
              <option value="debt_payment">Abono</option>
              <option value="debt_increase">Aumento</option>
            </SelectField>
            <NumberField label="Monto" value={moveForm.amount} onChange={(event) => setMoveForm({ ...moveForm, amount: event.target.value })} required />
            <SelectField label="Caja" value={moveForm.cashAccountId} onChange={(event) => setMoveForm({ ...moveForm, cashAccountId: event.target.value })}>
              <option value="">Sin caja</option>
              {activeData.cash_accounts.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </SelectField>
            <TextAreaField label="Detalle" value={moveForm.note} onChange={(event) => setMoveForm({ ...moveForm, note: event.target.value })} />
            <button className="primary-button" type="submit">
              Registrar movimiento
            </button>
          </form>
        </CollapsiblePanel>
      </section>

      <section className="panel stack">
        <div className="panel-head">
          <h3>Deudas organizadas</h3>
          <span className="muted-copy">Período visible: {timeSummary.etiqueta}</span>
        </div>
        <div className="metric-grid">
          <article className="metric-card negative">
            <span>Deudas creadas en período</span>
            <strong>{debtPeriodLines.length}</strong>
          </article>
          <article className="metric-card negative">
            <span>Saldo total actual</span>
            <strong>{money(debtLines.reduce((sum, item) => sum + item.balance, 0))}</strong>
          </article>
        </div>
        {groups.map((group) => (
          <GroupBlock key={group.group} title={group.group} total={group.total}>
            {group.records.map((item) => (
              <RecordCard
                key={item.id}
                title={item.name}
                subtitle={`${item.category} · saldo pendiente`}
                amount={item.balance}
                amountTone="negative"
                onOpen={() => openEntity("debts", item.id)}
                actions={
                  <div className="inline-actions" onClick={(event) => event.stopPropagation()}>
                    <button className="ghost-button compact" type="button" onClick={() => openEntity("debts", item.id, "edit")}>
                      Ver
                    </button>
                    <button className="ghost-button compact danger" type="button" onClick={() => void actions.archiveDebt(item)}>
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
