import { readJson } from "./store";
import type { DayDoc, FoodDoc, DayLog, Settings } from "./types";
import { DEFAULT_SETTINGS } from "./types";
import { DEMO, demoDay, demoFood, demoLog } from "./demo";

export type DayBundle = { date: string; day: DayDoc | null; food: FoodDoc | null; log: DayLog | null };
const safe = <T,>(p: string) => readJson<T>(p).then((r) => r.data).catch(() => null);

export async function loadDays(dates: string[]): Promise<DayBundle[]> {
  if (DEMO) return dates.map((date) => ({ date, day: demoDay(date), food: demoFood(date), log: demoLog(date) }));
  const [days, food, logs] = await Promise.all([
    Promise.all(dates.map((d) => safe<DayDoc>(`days/${d}.json`))),
    Promise.all(dates.map((d) => safe<FoodDoc>(`food/${d}.json`))),
    Promise.all(dates.map((d) => safe<DayLog>(`log/${d}.json`))),
  ]);
  return dates.map((date, i) => ({ date, day: days[i], food: food[i], log: logs[i] }));
}
export async function loadSettings(): Promise<Settings> {
  if (DEMO) return { ...DEFAULT_SETTINGS, weightGoal: 205 };
  const s = await safe<Settings>("settings.json");
  return { ...DEFAULT_SETTINGS, ...(s || {}) };
}
export async function lastSync(): Promise<{ receivedAt: string; points: number; days: string[]; via?: string } | null> {
  if (DEMO) return { receivedAt: new Date().toISOString(), points: 42, days: [] };
  return safe<any>("raw/latest.json");
}
export function configStatus() {
  if (DEMO) return { blob: true, password: true, anthropic: true, ingest: true };
  return {
    blob: !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID),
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
export async function lastKnock(): Promise<{ at: string; bytes: number } | null> {
  if (DEMO) return null;
  return safe<any>("raw/knock.json");
}
