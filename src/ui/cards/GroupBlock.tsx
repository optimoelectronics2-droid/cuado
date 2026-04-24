import { money } from "../../utils/format";

export const GroupBlock = ({
  title,
  total,
  children
}: {
  title: string;
  total: number;
  children: React.ReactNode;
}) => (
  <section className="group-block">
    <div className="group-header">
      <div>
        <strong>{title}</strong>
        <span>Resumen agrupado</span>
      </div>
      <b>{money(total)}</b>
    </div>
    <div className="group-body">{children}</div>
  </section>
);
