import { useMemo } from "react";
import { useAppContext } from "../../app/providers/AppProvider";

export const TimeScopeBar = () => {
  const { timeFilter, setTimeFilter, registryTree, timeSummary } = useAppContext();

  const years = useMemo(() => Object.keys(registryTree.años).sort((a, b) => b.localeCompare(a)), [registryTree]);
  const months = useMemo(() => Object.keys(registryTree.años[timeFilter.year]?.meses || {}).sort((a, b) => a.localeCompare(b)), [registryTree, timeFilter.year]);
  const weeks = useMemo(
    () => Object.keys(registryTree.años[timeFilter.year]?.meses[timeFilter.month]?.semanas || {}).sort((a, b) => a.localeCompare(b)),
    [registryTree, timeFilter.month, timeFilter.year]
  );
  const days = useMemo(
    () =>
      Object.keys(registryTree.años[timeFilter.year]?.meses[timeFilter.month]?.semanas[timeFilter.week]?.dias || {}).sort((a, b) => a.localeCompare(b)),
    [registryTree, timeFilter.month, timeFilter.week, timeFilter.year]
  );

  return (
    <section className="panel stack">
      <div className="panel-head">
        <h3>Tiempo</h3>
        <span className="muted-copy">{timeSummary.etiqueta}</span>
      </div>
      <div className="toolbar-grid time-grid">
        <label className="field">
          <span>Vista</span>
          <select value={timeFilter.nivel} onChange={(event) => setTimeFilter({ ...timeFilter, nivel: event.target.value as typeof timeFilter.nivel })}>
            <option value="año">Año</option>
            <option value="mes">Mes</option>
            <option value="semana">Semana</option>
            <option value="día">Día</option>
          </select>
        </label>
        <label className="field">
          <span>Año</span>
          <select value={timeFilter.year} onChange={(event) => setTimeFilter({ ...timeFilter, year: event.target.value })}>
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Mes</span>
          <select value={timeFilter.month} onChange={(event) => setTimeFilter({ ...timeFilter, month: event.target.value })}>
            {months.map((month) => (
              <option key={month} value={month}>
                {month}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Semana</span>
          <select value={timeFilter.week} onChange={(event) => setTimeFilter({ ...timeFilter, week: event.target.value })}>
            {weeks.map((week) => (
              <option key={week} value={week}>
                {week}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Día</span>
          <select value={timeFilter.day} onChange={(event) => setTimeFilter({ ...timeFilter, day: event.target.value })}>
            {days.map((day) => (
              <option key={day} value={day}>
                {day}
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
};
