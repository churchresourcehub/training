import type { DayDoc, Metric, Workout } from "./types";
// Health Auto Export REST payloads: { data: { metrics: [...], workouts: [...] } }. Fields vary by app version, so parse loosely.
export const KEEP: Record<string, string> = {
  step_count: "steps", active_energy: "activeKcal", basal_energy_burned: "basalKcal", resting_heart_rate: "restingHr",
  heart_rate_variability: "hrv", weight_body_mass: "weight", body_mass: "weight", vo2_max: "vo2max",
  walking_running_distance: "walkRunDist", apple_exercise_time: "exerciseMin", sleep_analysis: "sleep",
  dietary_energy: "dietKcal", protein: "dietProtein", body_fat_percentage: "bodyFat", respiratory_rate: "respRate",
};
function num(x: any): number | undefined { const n = typeof x === "object" && x ? x.qty : x; const v = Number(n); return Number.isFinite(v) ? v : undefined; }
function kcal(v: number, unit?: string) { return unit && unit.toLowerCase() === "kj" ? v / 4.184 : v; }
export function dateOf(s: string): string { return String(s).slice(0, 10); }

export function parsePayload(body: any) {
  const root = body?.data ?? body ?? {};
  const byDate = new Map<string, { metrics: Record<string, Metric>; workouts: Workout[] }>();
  const slot = (d: string) => { if (!byDate.has(d)) byDate.set(d, { metrics: {}, workouts: [] }); return byDate.get(d)!; };
  let seen = 0;
  for (const m of root.metrics || []) {
    const key = KEEP[m.name]; if (!key) continue;
    // sum within a day for additive metrics when the export isn't grouped by day
    const additive = ["steps", "activeKcal", "basalKcal", "walkRunDist", "exerciseMin", "dietKcal", "dietProtein"].includes(key);
    for (const p of m.data || []) {
      const d = dateOf(p.date || p.sleepEnd || p.inBedEnd || ""); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
      seen++;
      const s = slot(d);
      if (key === "sleep") {
        const hrs = num(p.totalSleep) ?? num(p.asleep) ?? ((num(p.core) || 0) + (num(p.deep) || 0) + (num(p.rem) || 0) || undefined);
        if (hrs === undefined) continue;
        s.metrics.sleep = { value: hrs, unit: "hr", extra: { deep: num(p.deep) || 0, rem: num(p.rem) || 0, core: num(p.core) || 0, inBed: num(p.inBed) || 0 } };
        continue;
      }
      let v = num(p.qty) ?? num(p.Avg) ?? num(p.avg); if (v === undefined) continue;
      if (key.endsWith("Kcal")) v = kcal(v, m.units);
      const prev = s.metrics[key];
      s.metrics[key] = { value: additive && prev ? prev.value + v : v, unit: key.endsWith("Kcal") ? "kcal" : m.units };
    }
  }
  for (const w of root.workouts || []) {
    const d = dateOf(w.start || ""); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
    seen++;
    const dur = num(w.duration);
    const startMs = Date.parse(String(w.start).replace(" ", "T").replace(/ ([+-]\d{2})(\d{2})$/, "$1:$2"));
    const endMs = Date.parse(String(w.end || "").replace(" ", "T").replace(/ ([+-]\d{2})(\d{2})$/, "$1:$2"));
    const durationMin = dur !== undefined ? dur / 60 : Number.isFinite(endMs - startMs) ? (endMs - startMs) / 60000 : 0;
    const energy = w.activeEnergyBurned ?? w.activeEnergy;
    const e = num(energy);
    slot(d).workouts.push({
      id: String(w.id || `${w.name}-${w.start}`), name: String(w.name || "Workout"), start: String(w.start), durationMin: Math.round(durationMin),
      distance: num(w.distance), distanceUnit: w.distance?.units, kcal: e !== undefined ? Math.round(kcal(e, energy?.units)) : undefined,
      avgHr: num(w.avgHeartRate) ?? num(w.heartRate?.avg) ?? undefined,
    });
  }
  return { byDate, seen };
}

export function mergeDay(cur: DayDoc, inc: { metrics: Record<string, Metric>; workouts: Workout[] }): DayDoc {
  const ids = new Map(cur.workouts.map((w) => [w.id, w]));
  for (const w of inc.workouts) ids.set(w.id, w);
  return { date: cur.date, metrics: { ...cur.metrics, ...inc.metrics }, workouts: [...ids.values()].sort((a, b) => a.start.localeCompare(b.start)), updatedAt: new Date().toISOString() };
}
