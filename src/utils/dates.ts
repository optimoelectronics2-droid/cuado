export const nowIso = () => new Date().toISOString();

export const toDayKey = (value: string) =>
  new Intl.DateTimeFormat("sv-SE", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date(value));

export const toMonthKey = (value: string) => {
  const date = new Date(value);
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

export const toYearKey = (value: string) => String(new Date(value).getFullYear());

export const toWeekKey = (value: string) => {
  const date = new Date(value);
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNumber = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNumber);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const weekNumber = Math.ceil((((target.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `semana_${String(weekNumber).padStart(2, "0")}`;
};

export const toTimeIndex = (value: string) => ({
  year: toYearKey(value),
  month: toMonthKey(value).slice(5),
  week: toWeekKey(value),
  day: toDayKey(value)
});
