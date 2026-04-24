import { useState } from "react";
import { useAppContext } from "../../app/providers/AppProvider";

export const LockScreen = () => {
  const { unlock, appName } = useAppContext();
  const [pin, setPin] = useState("");

  return (
    <main className="lock-shell">
      <section className="lock-panel">
        <p className="eyebrow">{appName}</p>
        <h1>Control financiero privado con PIN local.</h1>
        <p className="muted-copy">Sin servicios externos fuera de Firebase. Todo queda organizado por registros individuales y ledger detallado.</p>
        <form
          className="stack"
          onSubmit={(event) => {
            event.preventDefault();
            void unlock(pin);
          }}
        >
          <label className="field">
            <span>PIN</span>
            <input id="pin-local" name="pinLocal" value={pin} onChange={(event) => setPin(event.target.value)} type="password" inputMode="numeric" placeholder="0987" />
          </label>
          <button className="primary-button" type="submit">
            Desbloquear
          </button>
        </form>
      </section>
    </main>
  );
};
