import { useEffect, useState } from "react";
import { ledgerTabs } from "../../core/constants";
import { useAppContext } from "../../app/providers/AppProvider";
import { money, shortDate, shortDateTime, toSpanishAction, toSpanishCategory, toSpanishType } from "../../utils/format";
import { NumberField, SelectField, TextAreaField, TextField } from "../forms/FormFields";

const renderHistory = (entity: any) =>
  entity.changeLog?.length ? (
    <div className="stack">
      {entity.changeLog.map((entry: any) => (
        <article key={entry.id} className="timeline-card">
          <strong>{entry.action}</strong>
          <span>{shortDateTime(entry.timestamp)}</span>
        </article>
      ))}
    </div>
  ) : (
    <p className="muted-copy">Sin historial adicional.</p>
  );

export const Drawer = () => {
  const { drawer, closeDrawer, ledgerForDrawer, selectedEntity, selectedTransaction, setDrawerTab, confirmSmartDraft, actions, openTransaction } = useAppContext();
  const [editFields, setEditFields] = useState<Record<string, string>>({});
  const [movementFields, setMovementFields] = useState<Record<string, string>>({
    action: "debt_payment",
    amount: "",
    note: "",
    type: "income",
    category: "General",
    quantity: "",
    unitPrice: ""
  });

  useEffect(() => {
    if (selectedEntity) {
      setEditFields({
        name: String(selectedEntity.name || ""),
        note: String((selectedEntity as any).note || ""),
        category: String((selectedEntity as any).category || ""),
        initialAmount: String((selectedEntity as any).initialAmount || ""),
        amount: String((selectedEntity as any).amount || ""),
        openingBalance: String((selectedEntity as any).openingBalance || ""),
        costPrice: String((selectedEntity as any).costPrice || ""),
        salePrice: String((selectedEntity as any).salePrice || ""),
        sku: String((selectedEntity as any).sku || "")
      });
    } else if (selectedTransaction) {
      setEditFields({
        name: selectedTransaction.name,
        category: selectedTransaction.category,
        amount: String(selectedTransaction.amount),
        note: String(selectedTransaction.metadata["note"] || "")
      });
    }
  }, [selectedEntity, selectedTransaction]);

  if (drawer.kind === "none") {
    return null;
  }

  const saveEntity = async () => {
    if (!selectedEntity || drawer.kind !== "entity") {
      return;
    }

    if (drawer.module === "debts") {
      await actions.updateDebt(selectedEntity as any, {
        name: editFields.name,
        note: editFields.note,
        category: editFields.category,
        initialAmount: editFields.initialAmount.trim() ? Number(editFields.initialAmount) : (selectedEntity as any).initialAmount
      });
    } else if (drawer.module === "receivables") {
      await actions.updateReceivable(selectedEntity as any, {
        name: editFields.name,
        note: editFields.note,
        category: editFields.category,
        initialAmount: editFields.initialAmount.trim() ? Number(editFields.initialAmount) : (selectedEntity as any).initialAmount
      });
    } else if (drawer.module === "inventory") {
      await actions.updateInventoryItem(selectedEntity as any, {
        name: editFields.name,
        note: editFields.note,
        category: editFields.category,
        sku: editFields.sku,
        costPrice: editFields.costPrice.trim() ? Number(editFields.costPrice) : (selectedEntity as any).costPrice,
        salePrice: editFields.salePrice.trim() ? Number(editFields.salePrice) : (selectedEntity as any).salePrice
      });
    } else if (drawer.module === "cash") {
      await actions.updateCashAccount(selectedEntity as any, {
        name: editFields.name,
        note: editFields.note,
        kind: editFields.category || (selectedEntity as any).kind,
        openingBalance: editFields.openingBalance.trim() ? Number(editFields.openingBalance) : (selectedEntity as any).openingBalance
      });
    } else if (drawer.module === "expenses") {
      await actions.updateExpense(selectedEntity as any, {
        name: editFields.name,
        note: editFields.note,
        category: editFields.category,
        amount: editFields.amount.trim() ? Number(editFields.amount) : (selectedEntity as any).amount
      });
    }
  };

  const archiveEntity = async () => {
    if (!selectedEntity || drawer.kind !== "entity") {
      return;
    }

    if (drawer.module === "debts") await actions.archiveDebt(selectedEntity as any);
    if (drawer.module === "receivables") await actions.archiveReceivable(selectedEntity as any);
    if (drawer.module === "inventory") await actions.archiveInventoryItem(selectedEntity as any);
    if (drawer.module === "cash") await actions.archiveCashAccount(selectedEntity as any);
    if (drawer.module === "expenses") await actions.archiveExpense(selectedEntity as any);
    closeDrawer();
  };

  const saveTransaction = async () => {
    if (!selectedTransaction) {
      return;
    }
    await actions.updateTransaction(selectedTransaction, {
      name: editFields.name,
      category: editFields.category,
      amount: editFields.amount.trim() ? Number(editFields.amount) : selectedTransaction.amount,
      metadata: {
        note: editFields.note || ""
      }
    });
  };

  const removeTransaction = async (transaction: any) => {
    await actions.archiveTransaction(transaction);
    closeDrawer();
  };

  const addContextMovement = async () => {
    if (!selectedEntity || drawer.kind !== "entity") return;

    if (drawer.module === "debts") {
      await actions.addDebtMovement({
        debtId: selectedEntity.id,
        amount: movementFields.amount,
        action: (movementFields.action as "debt_payment" | "debt_increase") || "debt_payment",
        note: movementFields.note
      });
    } else if (drawer.module === "receivables") {
      await actions.addReceivableMovement({
        receivableId: selectedEntity.id,
        amount: movementFields.amount,
        action: (movementFields.action as "receivable_collection" | "receivable_increase") || "receivable_collection",
        note: movementFields.note
      });
    } else if (drawer.module === "cash") {
      await actions.addCashMovement({
        cashAccountId: selectedEntity.id,
        name: movementFields.note || selectedEntity.name,
        amount: movementFields.amount,
        type: (movementFields.type as "income" | "expense") || "income",
        category: movementFields.category || "Caja"
      });
    } else if (drawer.module === "inventory") {
      await actions.addInventoryMovement({
        inventoryId: selectedEntity.id,
        movementType: (movementFields.action as "purchased" | "sold" | "lost" | "adjustment") || "purchased",
        quantity: Number(movementFields.quantity || 0),
        unitPrice: movementFields.unitPrice ? Number(movementFields.unitPrice) : undefined,
        note: movementFields.note
      });
    }

    setMovementFields({
      action: drawer.module === "receivables" ? "receivable_collection" : drawer.module === "inventory" ? "purchased" : "debt_payment",
      amount: "",
      note: "",
      type: "income",
      category: "General",
      quantity: "",
      unitPrice: ""
    });
  };

  return (
    <div className="drawer-backdrop" onClick={closeDrawer}>
      <aside className="drawer-panel" onClick={(event) => event.stopPropagation()}>
        <button className="close-button" type="button" onClick={closeDrawer}>
          Cerrar
        </button>

        {drawer.kind === "confirmSmart" && drawer.draft ? (
          <section className="drawer-content">
            <p className="eyebrow">Registro inteligente</p>
            <h3>{drawer.draft.summary}</h3>
            {drawer.draft.missing.length ? <p className="muted-copy">Faltan: {drawer.draft.missing.join(", ")}. Si confirmas así, se usarán solo los campos ya interpretados.</p> : null}
            <button className="primary-button" type="button" onClick={() => void confirmSmartDraft()}>
              Confirmar borrador
            </button>
          </section>
        ) : null}

        {drawer.kind === "transaction" && selectedTransaction ? (
          <section className="drawer-content">
            <p className="eyebrow">Movimiento individual</p>
            <h3>{selectedTransaction.name}</h3>
            <div className="metric-inline">{money(selectedTransaction.amount)}</div>
            <div className="stack">
              <NumberField label="Monto" value={editFields.amount || ""} onChange={(event) => setEditFields({ ...editFields, amount: event.target.value })} />
              <TextField label="Nombre" value={editFields.name || ""} onChange={(event) => setEditFields({ ...editFields, name: event.target.value })} />
              <TextField label="Categoria" value={editFields.category || ""} onChange={(event) => setEditFields({ ...editFields, category: event.target.value })} />
              <TextAreaField label="Detalle" value={editFields.note || ""} onChange={(event) => setEditFields({ ...editFields, note: event.target.value })} />
              <article className="detail-card">
                <strong>Fecha</strong>
                <span>{shortDateTime(selectedTransaction.effectiveAt)}</span>
              </article>
              <article className="detail-card">
                <strong>Tipo</strong>
                <span>{toSpanishType(selectedTransaction.type)}</span>
              </article>
              <article className="detail-card">
                <strong>Acción</strong>
                <span>{toSpanishAction(String(selectedTransaction.metadata["action"] || "Sin acción"))}</span>
              </article>
              <article className="detail-card">
                <strong>Detalle guardado</strong>
                <span>{String(selectedTransaction.metadata["note"] || "Sin detalle")}</span>
              </article>
              <button className="primary-button" type="button" onClick={() => void saveTransaction()}>
                Guardar movimiento
              </button>
              <button className="ghost-button danger" type="button" onClick={() => void removeTransaction(selectedTransaction)}>
                Eliminar movimiento
              </button>
            </div>
          </section>
        ) : null}

        {drawer.kind === "entity" && selectedEntity && ledgerForDrawer ? (
          <section className="drawer-content">
            <p className="eyebrow">Registro detallado</p>
            <h3>{selectedEntity.name}</h3>
            <div className="drawer-tabs">
              {ledgerTabs.map((tab) => (
                <button key={tab.id} type="button" className={`chip-button ${drawer.tab === tab.id ? "active" : ""}`} onClick={() => setDrawerTab(tab.id)}>
                  {tab.label}
                </button>
              ))}
            </div>

            {drawer.tab === "summary" ? (
              <div className="stack">
                {"balance" in ledgerForDrawer.summary ? (
                  <article className="hero-balance">
                    <span>Balance actual</span>
                    <strong>{money(Number((ledgerForDrawer.summary as any).balance || 0))}</strong>
                  </article>
                ) : null}
                {"payments" in ledgerForDrawer.summary ? (
                  <article className="detail-card">
                    <strong>Abonos</strong>
                    <span>{money(Number((ledgerForDrawer.summary as any).payments || 0))}</span>
                  </article>
                ) : null}
                {"increases" in ledgerForDrawer.summary ? (
                  <article className="detail-card">
                    <strong>Aumentos</strong>
                    <span>{money(Number((ledgerForDrawer.summary as any).increases || 0))}</span>
                  </article>
                ) : null}
                {"collections" in ledgerForDrawer.summary ? (
                  <article className="detail-card">
                    <strong>Cobrado</strong>
                    <span>{money(Number((ledgerForDrawer.summary as any).collections || 0))}</span>
                  </article>
                ) : null}
                {"currentStock" in ledgerForDrawer.summary ? (
                  <article className="detail-card">
                    <strong>Stock actual</strong>
                    <span>{Number((ledgerForDrawer.summary as any).currentStock || 0)} unidades</span>
                  </article>
                ) : null}
                {"inventoryValue" in ledgerForDrawer.summary ? (
                  <article className="detail-card">
                    <strong>Valor de inventario</strong>
                    <span>{money(Number((ledgerForDrawer.summary as any).inventoryValue || 0))}</span>
                  </article>
                ) : null}
              </div>
            ) : null}

            {drawer.tab === "movements" ? (
              <div className="stack">
                {drawer.module === "debts" ? (
                  <section className="panel stack">
                    <div className="panel-head">
                      <h3>Agregar movimiento a la deuda</h3>
                    </div>
                    <SelectField
                      label="Tipo"
                      id="drawer-debt-action"
                      name="drawerDebtAction"
                      value={movementFields.action}
                      onChange={(event) => setMovementFields({ ...movementFields, action: event.target.value })}
                    >
                        <option value="debt_payment">Abono</option>
                        <option value="debt_increase">Aumento</option>
                    </SelectField>
                    <NumberField label="Monto" value={movementFields.amount || ""} onChange={(event) => setMovementFields({ ...movementFields, amount: event.target.value })} />
                    <TextAreaField label="Detalle" value={movementFields.note || ""} onChange={(event) => setMovementFields({ ...movementFields, note: event.target.value })} />
                    <button className="primary-button" type="button" onClick={() => void addContextMovement()}>
                      Guardar movimiento
                    </button>
                  </section>
                ) : null}
                {drawer.module === "receivables" ? (
                  <section className="panel stack">
                    <div className="panel-head">
                      <h3>Agregar movimiento al cobro</h3>
                    </div>
                    <SelectField
                      label="Tipo"
                      id="drawer-receivable-action"
                      name="drawerReceivableAction"
                      value={movementFields.action}
                      onChange={(event) => setMovementFields({ ...movementFields, action: event.target.value })}
                    >
                        <option value="receivable_collection">Abono recibido</option>
                        <option value="receivable_increase">Aumento</option>
                    </SelectField>
                    <NumberField label="Monto" value={movementFields.amount || ""} onChange={(event) => setMovementFields({ ...movementFields, amount: event.target.value })} />
                    <TextAreaField label="Detalle" value={movementFields.note || ""} onChange={(event) => setMovementFields({ ...movementFields, note: event.target.value })} />
                    <button className="primary-button" type="button" onClick={() => void addContextMovement()}>
                      Guardar movimiento
                    </button>
                  </section>
                ) : null}
                {drawer.module === "cash" ? (
                  <section className="panel stack">
                    <div className="panel-head">
                      <h3>Agregar movimiento a la caja</h3>
                    </div>
                    <SelectField
                      label="Tipo"
                      id="drawer-cash-type"
                      name="drawerCashType"
                      value={movementFields.type}
                      onChange={(event) => setMovementFields({ ...movementFields, type: event.target.value })}
                    >
                        <option value="income">Entrada</option>
                        <option value="expense">Salida</option>
                    </SelectField>
                    <NumberField label="Monto" value={movementFields.amount || ""} onChange={(event) => setMovementFields({ ...movementFields, amount: event.target.value })} />
                    <TextField label="Categoría" value={movementFields.category || ""} onChange={(event) => setMovementFields({ ...movementFields, category: event.target.value })} />
                    <TextAreaField label="Concepto" value={movementFields.note || ""} onChange={(event) => setMovementFields({ ...movementFields, note: event.target.value })} />
                    <button className="primary-button" type="button" onClick={() => void addContextMovement()}>
                      Guardar movimiento
                    </button>
                  </section>
                ) : null}
                {drawer.module === "inventory" ? (
                  <section className="panel stack">
                    <div className="panel-head">
                      <h3>Agregar movimiento al producto</h3>
                    </div>
                    <SelectField
                      label="Tipo"
                      id="drawer-inventory-action"
                      name="drawerInventoryAction"
                      value={movementFields.action}
                      onChange={(event) => setMovementFields({ ...movementFields, action: event.target.value })}
                    >
                        <option value="purchased">Compra</option>
                        <option value="sold">Venta</option>
                        <option value="lost">Pérdida</option>
                        <option value="adjustment">Ajuste</option>
                    </SelectField>
                    <NumberField label="Cantidad" value={movementFields.quantity || ""} onChange={(event) => setMovementFields({ ...movementFields, quantity: event.target.value })} />
                    <NumberField label="Precio unitario" value={movementFields.unitPrice || ""} onChange={(event) => setMovementFields({ ...movementFields, unitPrice: event.target.value })} />
                    <TextAreaField label="Detalle" value={movementFields.note || ""} onChange={(event) => setMovementFields({ ...movementFields, note: event.target.value })} />
                    <button className="primary-button" type="button" onClick={() => void addContextMovement()}>
                      Guardar movimiento
                    </button>
                  </section>
                ) : null}
                {ledgerForDrawer.groupedByDay.map((group) => (
                  <section key={group.group} className="ledger-day">
                    <div className="ledger-day-head">
                      <strong>{shortDate(group.group)}</strong>
                      <span>{money(group.total)}</span>
                    </div>
                    {group.records.map((record) => (
                      <article key={record.id} className="detail-card interactive-card" onClick={() => openTransaction(record.id)}>
                        <strong>{toSpanishCategory(record.category)}</strong>
                        <span>
                          {money(record.amount)} · {shortDateTime(record.effectiveAt)}
                        </span>
                        <small>{toSpanishAction(String(record.metadata["action"] || ""))}</small>
                        <small>{String(record.metadata["note"] || "Sin detalle")}</small>
                        <div className="inline-actions" onClick={(event) => event.stopPropagation()}>
                          <button className="ghost-button compact danger" type="button" onClick={() => void removeTransaction(record)}>
                            Eliminar
                          </button>
                        </div>
                      </article>
                    ))}
                  </section>
                ))}
              </div>
            ) : null}

            {drawer.tab === "edit" ? (
              <div className="stack">
                <TextField label="Nombre" value={editFields.name || ""} onChange={(event) => setEditFields({ ...editFields, name: event.target.value })} />
                {"initialAmount" in selectedEntity ? (
                  <NumberField label="Monto inicial" value={editFields.initialAmount || ""} onChange={(event) => setEditFields({ ...editFields, initialAmount: event.target.value })} />
                ) : null}
                {"amount" in selectedEntity ? (
                  <NumberField label="Monto" value={editFields.amount || ""} onChange={(event) => setEditFields({ ...editFields, amount: event.target.value })} />
                ) : null}
                {"openingBalance" in selectedEntity ? (
                  <NumberField label="Balance inicial" value={editFields.openingBalance || ""} onChange={(event) => setEditFields({ ...editFields, openingBalance: event.target.value })} />
                ) : null}
                {"costPrice" in selectedEntity ? (
                  <NumberField label="Costo" value={editFields.costPrice || ""} onChange={(event) => setEditFields({ ...editFields, costPrice: event.target.value })} />
                ) : null}
                {"salePrice" in selectedEntity ? (
                  <NumberField label="Precio venta" value={editFields.salePrice || ""} onChange={(event) => setEditFields({ ...editFields, salePrice: event.target.value })} />
                ) : null}
                {"sku" in selectedEntity ? (
                  <TextField label="SKU" value={editFields.sku || ""} onChange={(event) => setEditFields({ ...editFields, sku: event.target.value })} />
                ) : null}
                {"category" in selectedEntity || "kind" in selectedEntity ? (
                  <TextField
                    label={"kind" in selectedEntity ? "Tipo" : "Categoria"}
                    value={editFields.category || String((selectedEntity as any).kind || "")}
                    onChange={(event) => setEditFields({ ...editFields, category: event.target.value })}
                  />
                ) : null}
                {"note" in selectedEntity ? (
                  <TextAreaField label="Nota" value={editFields.note || ""} onChange={(event) => setEditFields({ ...editFields, note: event.target.value })} />
                ) : null}
                <button className="primary-button" type="button" onClick={() => void saveEntity()}>
                  Guardar cambios
                </button>
                <button className="ghost-button danger" type="button" onClick={() => void archiveEntity()}>
                  Archivar registro
                </button>
              </div>
            ) : null}

            {drawer.tab === "history" ? renderHistory(selectedEntity) : null}
          </section>
        ) : null}
      </aside>
    </div>
  );
};
