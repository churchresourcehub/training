import { readJson } from "./store";
import type { DayDoc, FoodDoc, Settings } from "./types";
import { DEFAULT_SETTINGS } from "./types";
export async function loadDays(dates: string[]) {
  const [days, food] = await Promise.all([
    Promise.all(dates.map((d) => readJson<DayDoc>(`days/${d}.json`).then((r) => r.data).catch(() => null))),
    Promise.all(dates.map((d) => readJson<FoodDoc>(`food/${d}.json`).then((r) => r.data).catch(() => null))),
  ]);
  return dates.map((date, i) => ({ date, day: days[i], food: food[i] }));
}
export async function loadSettings(): Promise<Settings> {
  try { const r = await readJson<Settings>("settings.json"); return { ...DEFAULT_SETTINGS, ...(r.data || {}) }; } catch { return DEFAULT_SETTINGS; }
}
export function configStatus() {
  return {
    blob: !!process.env.BLOB_READ_WRITE_TOKEN,
    password: !!process.env.PASSWORD,
    anthropic: !!process.env.ANTHROPIC_API_KEY,
    ingest: !!process.env.INGEST_TOKEN,
  };
}
