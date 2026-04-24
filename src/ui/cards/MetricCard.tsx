import { money } from "../../utils/format";

export const MetricCard = ({ label, value, tone = "neutral" }: { label: string; value: number; tone?: "neutral" | "positive" | "negative" }) => (
  <article className={`metric-card ${tone}`}>
    <span>{label}</span>
    <strong>{money(value)}</strong>
  </article>
);
