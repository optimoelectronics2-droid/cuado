import { money, shortDateTime } from "../../utils/format";

export interface RecordCardProps {
  title: string;
  subtitle: string;
  amount?: number;
  amountTone?: "positive" | "negative" | "neutral";
  timestamp?: string;
  onOpen?: () => void;
  actions?: React.ReactNode;
}

export const RecordCard = ({ title, subtitle, amount, amountTone = "neutral", timestamp, onOpen, actions }: RecordCardProps) => (
  <article className={`record-card ${onOpen ? "interactive" : ""}`} onClick={onOpen}>
    <div className="record-copy">
      <strong>{title}</strong>
      <span>{subtitle}</span>
      {timestamp ? <small>{shortDateTime(timestamp)}</small> : null}
    </div>
    <div className="record-side">
      {typeof amount === "number" ? <div className={`record-amount ${amountTone}`}>{money(amount)}</div> : null}
      {actions}
    </div>
  </article>
);
