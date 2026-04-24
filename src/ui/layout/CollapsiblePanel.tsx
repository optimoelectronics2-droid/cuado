import { useState } from "react";

export const CollapsiblePanel = ({
  title,
  subtitle,
  defaultOpen = false,
  children
}: {
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="panel stack">
      <div className="panel-head">
        <div>
          <h3>{title}</h3>
          {subtitle ? <span className="muted-copy">{subtitle}</span> : null}
        </div>
        <button className="ghost-button compact" type="button" onClick={() => setOpen((value) => !value)}>
          {open ? "Ocultar" : "Abrir"}
        </button>
      </div>
      {open ? children : null}
    </section>
  );
};
