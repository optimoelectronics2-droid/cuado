import { useState } from "react";
import { useAppContext } from "../../app/providers/AppProvider";
import { TextField } from "../../ui/forms/FormFields";

export const SettingsScreen = () => {
  const { session, backend, changePin } = useAppContext();
  const [form, setForm] = useState({ currentPin: "", nextPin: "" });

  return (
    <div className="screen-grid">
      <section className="panel stack">
        <div className="panel-head">
          <h3>Seguridad</h3>
        </div>
        <article className="detail-card">
          <strong>Sesion</strong>
          <span>{session.unlocked ? "Desbloqueada" : "Bloqueada"}</span>
        </article>
        <article className="detail-card">
          <strong>Usuario local</strong>
          <span>{session.userId || "No inicializado"}</span>
        </article>
        <article className="detail-card">
          <strong>Backend</strong>
          <span>
            {backend.mode} {backend.issue ? `· ${backend.issue}` : ""}
          </span>
        </article>
      </section>

      <form
        className="panel stack"
        onSubmit={(event) => {
          event.preventDefault();
          void changePin(form.currentPin, form.nextPin);
          setForm({ currentPin: "", nextPin: "" });
        }}
      >
        <div className="panel-head">
          <h3>Cambiar PIN</h3>
        </div>
        <TextField label="PIN actual" type="password" value={form.currentPin} onChange={(event) => setForm({ ...form, currentPin: event.target.value })} />
        <TextField label="PIN nuevo" type="password" value={form.nextPin} onChange={(event) => setForm({ ...form, nextPin: event.target.value })} />
        <button className="primary-button" type="submit">
          Actualizar PIN
        </button>
      </form>
    </div>
  );
};
