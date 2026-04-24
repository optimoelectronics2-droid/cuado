import { useAppContext } from "../../app/providers/AppProvider";
import { RecordCard } from "../../ui/cards/RecordCard";
import { toSpanishAction, toSpanishCategory, toSpanishType } from "../../utils/format";

export const DashboardScreen = () => {
  const { dashboard, openTransaction, timeSummary } = useAppContext();
  const hasData = dashboard.recentActivity.length > 0;

  if (!hasData) {
    return (
      <div className="screen-grid">
        <section className="panel stack">
          <div className="panel-head">
            <h3>Inicio</h3>
            <span className="muted-copy">{timeSummary.etiqueta}</span>
          </div>
          <p className="muted-copy">No hay datos registrados aún.</p>
        </section>
      </div>
    );
  }

  return (
    <div className="screen-grid">
      <section className="panel stack">
        <div className="panel-head">
          <h3>Actividad reciente real</h3>
          <span className="muted-copy">{timeSummary.etiqueta}</span>
        </div>
        <p className="muted-copy">Aquí solo se muestran registros reales ya guardados. No se generan balances automáticos en esta vista.</p>
        <div className="stack">
          {dashboard.recentActivity.map((item) => (
            <RecordCard
              key={item.id}
              title={item.name}
              subtitle={`${toSpanishType(item.type)} · ${toSpanishCategory(item.category)} · ${String(item.metadata["note"] || toSpanishAction(String(item.metadata["action"] || item.type)))}`}
              amount={item.amount}
              amountTone={item.direction === "out" ? "negative" : "positive"}
              timestamp={item.effectiveAt}
              onOpen={() => openTransaction(item.id)}
            />
          ))}
        </div>
      </section>
    </div>
  );
};
