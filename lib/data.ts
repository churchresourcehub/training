import { readJson } from "./store";
import type { DayDoc, FoodDoc, DayLog, Settings, YearDoc, DayRead, Measure, MeasureDoc } from "./types";
import { DEFAULT_SETTINGS } from "./types";
import { DEMO, demoDay, demoFood, demoLog } from "./demo";
import { settleDay } from "./clean";

export type DayBundle = { date: string; day: DayDoc | null; food: FoodDoc | null; log: DayLog | null };
const safe = <T,>(p: string) => readJson<T>(p).then((r) => r.data).catch(() => null);

async function loadYears(years: string[]): Promise<Record<string, YearDoc | null>> {
  const docs = await Promise.all(years.map((y) => safe<YearDoc>(`y/${y}.json`)));
  for (const doc of docs) if (doc) for (const d of Object.values(doc.days) as DayDoc[]) settleDay(d);
  return Object.fromEntries(years.map((y, i) => [y, docs[i]]));
}
export async function loadDays(dates: string[]): Promise<DayBundle[]> {
  if (DEMO) return dates.map((date) => ({ date, day: demoDay(date), food: demoFood(date), log: demoLog(date) }));
  const [years, food, logs] = await Promise.all([
    loadYears([...new Set(dates.map((d) => d.slice(0, 4)))]),
    Promise.all(dates.map((d) => safe<FoodDoc>(`food/${d}.json`))),
    Promise.all(dates.map((d) => safe<DayLog>(`log/${d}.json`))),
  ]);
  return dates.map((date, i) => ({ date, day: years[date.slice(0, 4)]?.days[date] || null, food: food[i], log: logs[i] }));
}
// Health data only (no food or notes), for charts and baselines. Cheap: one read per year.
export async function loadHealth(dates: string[]): Promise<(DayDoc | null)[]> {
  if (DEMO) return dates.map(demoDay);
  const years = await loadYears([...new Set(dates.map((d) => d.slice(0, 4)))]);
  return dates.map((d) => years[d.slice(0, 4)]?.days[d] || null);
}
// Every day on record, oldest first.
export async function loadHistory(): Promise<DayDoc[]> {
  if (DEMO) { const { lastNDays } = await import("./dates"); return lastNDays(900).map(demoDay).filter((d): d is DayDoc => !!d); }
  const ix = await safe<{ years: string[] }>("y/index.json");
  const docs = await loadYears(ix?.years || []);
  return Object.values(docs).flatMap((d) => (d ? Object.values(d.days) : [])).sort((a, b) => a.date.localeCompare(b.date));
}
export async function loadRead(date: string): Promise<DayRead | null> {
  if (DEMO) return null;
  return safe<DayRead>(`ai/${date}.json`);
}
export async function loadSettings(): Promise<Settings> {
  if (DEMO) return { ...DEFAULT_SETTINGS, weightGoal: 205 };
  const s = await safe<Settings>("settings.json");
  return { ...DEFAULT_SETTINGS, ...(s || {}) };
}
export async function lastSync(): Promise<{ receivedAt: string; points: number; days: string[]; via?: string; first?: string; last?: string } | null> {
  if (DEMO) return { receivedAt: new Date().toISOString(), points: 42, days: [] };
  return safe<any>("raw/latest.json");
}
export function configStatus() {
  if (DEMO) return { blob: true, password: true, anthropic: true, ingest: true };
  return {
    blob: !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID || (process.env.NODE_ENV !== "production" && process.env.HUB_LOCAL_DIR)),
    password: !!process.env.PASSWORD,
    anthropic: !!process.env.ANTHROPIC_API_KEY,
    ingest: !!process.env.INGEST_TOKEN,
  };
}
// Round-trip test so Setup can show whether storage really works, and why not.
export async function storageCheck(): Promise<{ ok: boolean; error?: string }> {
  if (DEMO) return { ok: true };
  try {
    const { writeJson } = await import("./store");
    const stamp = new Date().toISOString();
    await writeJson("health/ping.json", { stamp });
    const r = await readJson<{ stamp: string }>("health/ping.json");
    return r.data?.stamp === stamp ? { ok: true } : { ok: false, error: "Wrote a test file but could not read it back." };
  } catch (e: any) { return { ok: false, error: String(e?.message || e).slice(0, 300) }; }
}
export async function lastRejected(): Promise<{ at: string; reason: string } | null> {
  if (DEMO) return null;
  return safe<any>("raw/rejected.json");
}
export type SyncKind = { at: string; metrics: string[]; workouts: number; sources: string[] };
export async function lastByKind(): Promise<{ metrics: SyncKind | null; workouts: SyncKind | null }> {
  if (DEMO) return { metrics: null, workouts: null };
  const [metrics, workouts] = await Promise.all([safe<SyncKind>("raw/metrics.json"), safe<SyncKind>("raw/workouts.json")]);
  return { metrics, workouts };
}
export async function lastKnock(): Promise<{ at: string; bytes: number } | null> {
  if (DEMO) return null;
  return safe<any>("raw/knock.json");
}

export async function loadMeasures(): Promise<Measure[]> {
  if (DEMO) return [];
  return ((await safe<MeasureDoc>("measure.json"))?.entries || []).sort((a, b) => a.date.localeCompare(b.date));
}
