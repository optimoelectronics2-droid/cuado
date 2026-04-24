import { useState } from "react";
import { useAppContext } from "../../app/providers/AppProvider";
import { NumberField, SelectField, TextAreaField, TextField } from "../../ui/forms/FormFields";
import { RecordCard } from "../../ui/cards/RecordCard";
import { computeCashBalance } from "../../core/calculations/calculations.service";
import { CollapsiblePanel } from "../../ui/layout/CollapsiblePanel";

export const CashScreen = () => {
  const { activeData, scopedCollections, actions, openEntity, timeSummary } = useAppContext();
  const [accountForm, setAccountForm] = useState({ name: "", kind: "Caja", openingBalance: "", note: "" });
  const [movementForm, setMovementForm] = useState({ cashAccountId: "", name: "", amount: "", type: "income" as "income" | "expense", category: "Caja", note: "" });
  const [transferForm, setTransferForm] = useState({ fromAccountId: "", toAccountId: "", amount: "", name: "Transferencia interna", note: "" });

  const accounts = activeData.cash_accounts.map((account) => ({
    ...account,
    balance: computeCashBalance(account, activeData.transactions)
  }));

  return (
    <div className="screen-grid">
      <section className="split-grid">
        <CollapsiblePanel title="Registrar caja" subtitle="Formulario desplegable">
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              void actions.createCashAccount({ ...accountForm, openingBalance: accountForm.openingBalance });
              setAccountForm({ name: "", kind: "Caja", openingBalance: "", note: "" });
            }}
          >
            <TextField label="Nombre" value={accountForm.name} onChange={(event) => setAccountForm({ ...accountForm, name: event.target.value })} required />
            <TextField label="Tipo" value={accountForm.kind} onChange={(event) => setAccountForm({ ...accountForm, kind: event.target.value })} />
            <NumberField label="Balance inicial" value={accountForm.openingBalance} onChange={(event) => setAccountForm({ ...accountForm, openingBalance: event.target.value })} required />
            <TextAreaField label="Nota" value={accountForm.note} onChange={(event) => setAccountForm({ ...accountForm, note: event.target.value })} />
            <button className="primary-button" type="submit">
              Crear caja
            </button>
          </form>
        </CollapsiblePanel>

        <CollapsiblePanel title="Registrar movimiento de caja" subtitle="Formulario desplegable">
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              void actions.addCashMovement({
                cashAccountId: movementForm.cashAccountId,
                name: movementForm.name,
                amount: movementForm.amount,
                type: movementForm.type,
                category: movementForm.category,
                note: movementForm.note
              });
              setMovementForm({ cashAccountId: "", name: "", amount: "", type: "income", category: "Caja", note: "" });
            }}
          >
            <SelectField label="Caja" value={movementForm.cashAccountId} onChange={(event) => setMovementForm({ ...movementForm, cashAccountId: event.target.value })}>
              <option value="">Selecciona caja</option>
              {accounts.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </SelectField>
            <TextField label="Concepto" value={movementForm.name} onChange={(event) => setMovementForm({ ...movementForm, name: event.target.value })} required />
            <SelectField label="Tipo" value={movementForm.type} onChange={(event) => setMovementForm({ ...movementForm, type: event.target.value as "income" | "expense" })}>
              <option value="income">Entrada</option>
              <option value="expense">Salida</option>
            </SelectField>
            <NumberField label="Monto" value={movementForm.amount} onChange={(event) => setMovementForm({ ...movementForm, amount: event.target.value })} required />
            <TextField label="Categoria" value={movementForm.category} onChange={(event) => setMovementForm({ ...movementForm, category: event.target.value })} />
            <button className="primary-button" type="submit">
              Registrar movimiento
            </button>
          </form>
        </CollapsiblePanel>
      </section>

      <CollapsiblePanel title="Transferencia interna" subtitle="Formulario desplegable">
        <form
          className="toolbar-grid"
          onSubmit={(event) => {
            event.preventDefault();
            void actions.transferBetweenAccounts({
              fromAccountId: transferForm.fromAccountId,
              toAccountId: transferForm.toAccountId,
              amount: transferForm.amount,
              name: transferForm.name,
              note: transferForm.note
            });
            setTransferForm({ fromAccountId: "", toAccountId: "", amount: "", name: "Transferencia interna", note: "" });
          }}
        >
          <SelectField label="Desde" value={transferForm.fromAccountId} onChange={(event) => setTransferForm({ ...transferForm, fromAccountId: event.target.value })}>
            <option value="">Caja origen</option>
            {accounts.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </SelectField>
          <SelectField label="Hacia" value={transferForm.toAccountId} onChange={(event) => setTransferForm({ ...transferForm, toAccountId: event.target.value })}>
            <option value="">Caja destino</option>
            {accounts.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </SelectField>
          <NumberField label="Monto" value={transferForm.amount} onChange={(event) => setTransferForm({ ...transferForm, amount: event.target.value })} />
          <button className="primary-button align-end" type="submit">
            Transferir
          </button>
        </form>
      </CollapsiblePanel>

      <section className="panel stack">
        <div className="panel-head">
          <h3>Cajas registradas</h3>
          <span className="muted-copy">{timeSummary.etiqueta}</span>
        </div>
        <div className="metric-grid">
          <article className="metric-card">
            <span>Cuentas visibles</span>
            <strong>{scopedCollections.cash_accounts.length}</strong>
          </article>
          <article className="metric-card">
            <span>Balance total actual</span>
            <strong>{accounts.reduce((sum, item) => sum + item.balance, 0).toLocaleString("es-DO", { style: "currency", currency: "DOP" })}</strong>
          </article>
        </div>
        {accounts.map((item) => (
          <RecordCard
            key={item.id}
            title={item.name}
            subtitle={`${item.kind} · balance dinamico`}
            amount={item.balance}
            onOpen={() => openEntity("cash", item.id)}
            actions={
              <div className="inline-actions" onClick={(event) => event.stopPropagation()}>
                <button className="ghost-button compact" type="button" onClick={() => openEntity("cash", item.id, "edit")}>
                  Ver
                </button>
                <button className="ghost-button compact danger" type="button" onClick={() => void actions.archiveCashAccount(item)}>
                  Archivar
                </button>
              </div>
            }
          />
        ))}
      </section>
    </div>
  );
};
