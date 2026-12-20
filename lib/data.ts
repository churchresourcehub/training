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
    blob: !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID),
    password: !!process.env.PASSWORD,
    anthropic: !!process.env.ANTHROPIC_API_KEY,
    ingest: !!process.env.INGEST_TOKEN,
  };
}

// Round-trip test so Setup can show whether storage really works, and why not.
export async function storageCheck(): Promise<{ ok: boolean; error?: string }> {
  try {
    const { writeJson } = await import("./store");
    const stamp = new Date().toISOString();
    await writeJson("health/ping.json", { stamp });
    const r = await readJson<{ stamp: string }>("health/ping.json");
    return r.data?.stamp === stamp ? { ok: true } : { ok: false, error: "Wrote a test file but could not read it back." };
  } catch (e: any) { return { ok: false, error: String(e?.message || e).slice(0, 300) }; }
}
