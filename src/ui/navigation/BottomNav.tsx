import { primaryNavItems } from "../../core/constants";
import { useAppContext } from "../../app/providers/AppProvider";
import type { RouteId } from "../../core/transactions/transaction-types";

const MobileNavIcon = ({ route }: { route: RouteId }) => {
  if (route === "dashboard") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    );
  }
  if (route === "transactions") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 7h14M5 12h14M5 17h9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="17.5" cy="17" r="1.5" fill="currentColor" />
      </svg>
    );
  }
  if (route === "debts") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 7h10v10H7z" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M15.5 8.5 9 15m0-6.5h6.5V15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4.5" y="6" width="15" height="12" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 12h8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
};

export const BottomNav = ({ hidden, onToggle }: { hidden: boolean; onToggle: () => void }) => {
  const { route, setRoute } = useAppContext();

  return (
    <>
      <button className="dock-toggle" type="button" onClick={onToggle}>
        {hidden ? "Mostrar barra" : "Ocultar barra"}
      </button>
      {!hidden ? (
        <nav className="bottom-nav">
          {primaryNavItems.map((item) => (
            <button key={item.id} className={`tab-button ${route === item.id ? "active" : ""}`} type="button" onClick={() => setRoute(item.id)}>
              <span className="tab-icon">
                <MobileNavIcon route={item.id} />
              </span>
              <strong>{item.label}</strong>
            </button>
          ))}
        </nav>
      ) : null}
    </>
  );
};
