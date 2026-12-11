export const pad = (n: number) => String(n).padStart(2, "0");
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const monday = (d: Date) => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return ymd(x); };
export const dnum = (s: string) => { const [a, b, c] = s.split("-").map(Number); return Date.UTC(a, b - 1, c) / 864e5; };
export const fmt = (s: number) => `${Math.floor(s / 60)}:${pad(s % 60)}`;
export const fmtLong = (s: number) => (s >= 3600 ? `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}` : fmt(s));
// n — номер дня от эпохи (UTC)
export const ymdN = (n: number) => new Date(n * 864e5).toISOString().slice(0, 10);
export const todayS = () => ymd(new Date());

export const WD = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
// «сегодня» / «завтра» / «5 июн.»
export const dayLabel = (ds: string, today: string) =>
  ds === today ? "сегодня" : ds === ymdN(dnum(today) + 1) ? "завтра" : new Date(dnum(ds) * 864e5).toLocaleDateString("ru-RU", { day: "numeric", month: "short", timeZone: "UTC" });
