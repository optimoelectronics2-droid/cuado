import { useEffect, useMemo, useState } from "react";
import { navItems, secondaryNavItems } from "../../core/constants";
import { BottomNav } from "../navigation/BottomNav";
import { ToastBanner } from "../feedback/ToastBanner";
import { Drawer } from "../modals/Drawer";
import { useAppContext } from "../../app/providers/AppProvider";

export const AppShell = ({ children }: { children: React.ReactNode }) => {
  const { backend, route, setRoute, searchQuery, setSearchQuery, smartEntryInput, setSmartEntryInput, performSmartEntry, lock } = useAppContext();
  const [showTools, setShowTools] = useState(false);
  const [showModules, setShowModules] = useState(false);
  const [hideDock, setHideDock] = useState(false);
  const [hideHeader, setHideHeader] = useState(false);

  const currentLabel = useMemo(() => navItems.find((item) => item.id === route)?.label || "Módulo", [route]);

  useEffect(() => {
    const timer = window.setTimeout(() => setHideHeader(true), 2200);
    let lastY = window.scrollY;
    const onScroll = () => {
      const currentY = window.scrollY;
      if (currentY > lastY && currentY > 48) {
        setHideHeader(true);
      } else if (currentY < lastY && currentY < 24) {
        setHideHeader(false);
      }
      lastY = currentY;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div className="app-shell">
      <div className="app-frame">
        {hideHeader ? (
          <button className="header-toggle" type="button" onClick={() => setHideHeader(false)}>
            Mostrar panel
          </button>
        ) : null}
        <header className={`mobile-header ${hideHeader ? "hidden" : ""}`}>
          <div className="mobile-header-copy">
            <p className="eyebrow">Trifusion</p>
            <h1>{currentLabel}</h1>
          </div>
          <div className="mobile-header-actions">
            <button className="ghost-button compact" type="button" onClick={() => setShowModules((value) => !value)}>
              Módulos
            </button>
            <button className="ghost-button compact" type="button" onClick={() => setShowTools((value) => !value)}>
              Herramientas
            </button>
            <button className="ghost-button compact" type="button" onClick={lock}>
              Bloquear
            </button>
          </div>
        </header>

        {showModules ? (
          <section className="mobile-sheet">
            <div className="mobile-sheet-head">
              <strong>Módulos extra</strong>
              <button className="ghost-button compact" type="button" onClick={() => setShowModules(false)}>
                Cerrar
              </button>
            </div>
            <div className="module-chip-grid">
              {secondaryNavItems.map((item) => (
                <button
                  key={item.id}
                  className={`module-chip ${route === item.id ? "active" : ""}`}
                  type="button"
                  onClick={() => {
                    setRoute(item.id);
                    setShowModules(false);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {showTools ? (
          <section className="mobile-sheet tools-sheet">
            <div className="mobile-sheet-head">
              <strong>Herramientas</strong>
              <button className="ghost-button compact" type="button" onClick={() => setShowTools(false)}>
                Cerrar
              </button>
            </div>
            <label className="field command-field">
              <span>Búsqueda global</span>
              <input id="busqueda-global" name="busquedaGlobal" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Buscar por nombre o categoría..." />
            </label>
            <div className="smart-entry mobile-smart-entry">
              <label className="field">
                <span>Registro inteligente</span>
                <input
                  id="registro-inteligente"
                  name="registroInteligente"
                  value={smartEntryInput}
                  onChange={(event) => setSmartEntryInput(event.target.value)}
                  placeholder="Ej: regístrame gasto de taxi 500"
                />
              </label>
              <button className="primary-button" type="button" onClick={performSmartEntry}>
                Registrar
              </button>
            </div>
            {backend.issue ? (
              <div className={`status-banner ${backend.mode}`}>
                <strong>{backend.mode === "local" ? "Modo local" : "Firebase"}</strong>
                <span>{backend.issue}</span>
              </div>
            ) : null}
          </section>
        ) : null}

        <ToastBanner />
        <main className={`page-shell ${hideDock ? "dock-hidden" : ""}`}>{children}</main>
      </div>
      <BottomNav hidden={hideDock} onToggle={() => setHideDock((value) => !value)} />
      <Drawer />
    </div>
  );
};
