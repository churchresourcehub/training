export const TZ = process.env.HUB_TIMEZONE || "America/Chicago";
const DEMO_TODAY = process.env.NODE_ENV !== "production" ? process.env.HUB_DEMO_TODAY : undefined;
export function today(): string { return DEMO_TODAY || new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date()); }
export function nowTime(): string { return new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(new Date()); }
export function addDays(d: string, n: number): string { const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
export function lastNDays(n: number, end = today()): string[] { return Array.from({ length: n }, (_, i) => addDays(end, i - n + 1)); }
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { ...o, timeZone: "UTC" });
export const weekday = (d: string) => fmt(d, { weekday: "short" });
export const weekdayLong = (d: string) => fmt(d, { weekday: "long" });
export const pretty = (d: string) => fmt(d, { month: "short", day: "numeric" });
export const dayNum = (d: string) => Number(d.slice(8, 10));
export function daysUntil(d: string) { return Math.round((Date.parse(d + "T12:00:00Z") - Date.parse(today() + "T12:00:00Z")) / 86400000); }
export function mondayOf(d: string) { const dow = (new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7; return addDays(d, -dow); }
export function hm(min: number) { const m = Math.round(min); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; }
