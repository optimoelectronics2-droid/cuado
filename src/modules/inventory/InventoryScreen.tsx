import { useState } from "react";
import { useAppContext } from "../../app/providers/AppProvider";
import { GroupBlock } from "../../ui/cards/GroupBlock";
import { RecordCard } from "../../ui/cards/RecordCard";
import { NumberField, SelectField, TextAreaField, TextField } from "../../ui/forms/FormFields";
import { groupByCategory } from "../../core/grouping/grouping.service";
import { computeInventoryStats } from "../../core/calculations/calculations.service";
import { inventoryMovementTypes } from "../../core/constants";
import { CollapsiblePanel } from "../../ui/layout/CollapsiblePanel";

export const InventoryScreen = () => {
  const { activeData, scopedCollections, actions, openEntity, timeSummary } = useAppContext();
  const [createForm, setCreateForm] = useState({ name: "", sku: "", costPrice: "", salePrice: "", note: "", category: "Inventario" });
  const [moveForm, setMoveForm] = useState({ inventoryId: "", movementType: "purchased" as "purchased" | "sold" | "lost" | "adjustment", quantity: "", unitPrice: "", cashAccountId: "", note: "" });

  const inventoryLines = activeData.inventory.map((item) => ({
    ...item,
    ...computeInventoryStats(item, activeData.transactions)
  }));

  return (
    <div className="screen-grid">
      <section className="split-grid">
        <CollapsiblePanel title="Registrar producto" subtitle="Formulario desplegable">
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              void actions.createInventoryItem({
                ...createForm,
                costPrice: createForm.costPrice,
                salePrice: createForm.salePrice
              });
              setCreateForm({ name: "", sku: "", costPrice: "", salePrice: "", note: "", category: "Inventario" });
            }}
          >
            <TextField label="Producto" value={createForm.name} onChange={(event) => setCreateForm({ ...createForm, name: event.target.value })} required />
            <TextField label="SKU" value={createForm.sku} onChange={(event) => setCreateForm({ ...createForm, sku: event.target.value })} />
            <NumberField label="Costo unitario" value={createForm.costPrice} onChange={(event) => setCreateForm({ ...createForm, costPrice: event.target.value })} required />
            <NumberField label="Precio de venta" value={createForm.salePrice} onChange={(event) => setCreateForm({ ...createForm, salePrice: event.target.value })} required />
            <TextField label="Categoria" value={createForm.category} onChange={(event) => setCreateForm({ ...createForm, category: event.target.value })} />
            <TextAreaField label="Nota" value={createForm.note} onChange={(event) => setCreateForm({ ...createForm, note: event.target.value })} />
            <button className="primary-button" type="submit">
              Guardar producto
            </button>
          </form>
        </CollapsiblePanel>

        <CollapsiblePanel title="Registrar movimiento de stock" subtitle="Formulario desplegable">
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              void actions.addInventoryMovement({
                inventoryId: moveForm.inventoryId,
                movementType: moveForm.movementType,
                quantity: Number(moveForm.quantity),
                unitPrice: moveForm.unitPrice || undefined,
                cashAccountId: moveForm.cashAccountId,
                note: moveForm.note
              });
              setMoveForm({ inventoryId: "", movementType: "purchased", quantity: "", unitPrice: "", cashAccountId: "", note: "" });
            }}
          >
            <SelectField label="Producto" value={moveForm.inventoryId} onChange={(event) => setMoveForm({ ...moveForm, inventoryId: event.target.value })}>
              <option value="">Selecciona producto</option>
              {activeData.inventory.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </SelectField>
            <SelectField label="Tipo de movimiento" value={moveForm.movementType} onChange={(event) => setMoveForm({ ...moveForm, movementType: event.target.value as any })}>
              {inventoryMovementTypes.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </SelectField>
            <NumberField label="Cantidad" value={moveForm.quantity} onChange={(event) => setMoveForm({ ...moveForm, quantity: event.target.value })} required />
            <NumberField label="Precio unitario opcional" value={moveForm.unitPrice} onChange={(event) => setMoveForm({ ...moveForm, unitPrice: event.target.value })} />
            <SelectField label="Caja relacionada" value={moveForm.cashAccountId} onChange={(event) => setMoveForm({ ...moveForm, cashAccountId: event.target.value })}>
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
          <h3>Stock por categoria</h3>
          <span className="muted-copy">{timeSummary.etiqueta}</span>
        </div>
        <div className="metric-grid">
          <article className="metric-card">
            <span>Productos visibles</span>
            <strong>{scopedCollections.inventory.length}</strong>
          </article>
          <article className="metric-card">
            <span>Valor total actual</span>
            <strong>{inventoryLines.reduce((sum, item) => sum + item.inventoryValue, 0).toLocaleString("es-DO", { style: "currency", currency: "DOP" })}</strong>
          </article>
        </div>
        {groupByCategory(inventoryLines, (item) => item.inventoryValue).map((group) => (
          <GroupBlock key={group.group} title={group.group} total={group.total}>
            {group.records.map((item) => (
              <RecordCard
                key={item.id}
                title={item.name}
                subtitle={`Stock ${item.currentStock} · vendido ${item.sold} · perdido ${item.lost}`}
                amount={item.inventoryValue}
                onOpen={() => openEntity("inventory", item.id)}
                actions={
                  <div className="inline-actions" onClick={(event) => event.stopPropagation()}>
                    <button className="ghost-button compact" type="button" onClick={() => openEntity("inventory", item.id, "edit")}>
                      Ver
                    </button>
                    <button className="ghost-button compact danger" type="button" onClick={() => void actions.archiveInventoryItem(item)}>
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
