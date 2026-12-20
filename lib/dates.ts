export const TZ = process.env.HUB_TIMEZONE || "America/Chicago";
export function today(): string { return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date()); }
export function nowTime(): string { return new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(new Date()); }
export function addDays(d: string, n: number): string { const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
export function lastNDays(n: number, end = today()): string[] { return Array.from({ length: n }, (_, i) => addDays(end, i - n + 1)); }
export function weekday(d: string) { return new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }); }
export function pretty(d: string) { return new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }); }
export function daysUntil(d: string) { return Math.round((Date.parse(d + "T12:00:00Z") - Date.parse(today() + "T12:00:00Z")) / 86400000); }
