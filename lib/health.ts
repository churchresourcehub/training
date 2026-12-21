import type { DayDoc, Metric, Workout } from "./types";
import { sportOfName } from "./sport";
// Health Auto Export payloads: { data: { metrics: [...], workouts: [...] } }. Fields vary by app version, so parse loosely.
export const KEEP: Record<string, string> = {
  step_count: "steps", active_energy: "activeKcal", basal_energy_burned: "basalKcal", resting_heart_rate: "restingHr",
  heart_rate_variability: "hrv", weight_body_mass: "weight", body_mass: "weight", vo2_max: "vo2max",
  walking_running_distance: "walkRunDist", apple_exercise_time: "exerciseMin", sleep_analysis: "sleep",
  dietary_energy: "dietKcal", protein: "dietProtein", body_fat_percentage: "bodyFat", respiratory_rate: "respRate",
  lean_body_mass: "leanMass", body_mass_index: "bmi", waist_circumference: "waist", height: "height",
  heart_rate: "hr", walking_heart_rate_average: "walkHr", cycling_distance: "cycleDist", swimming_distance: "swimDist",
  flights_climbed: "flights", cardio_recovery: "hrRecovery",
};
const ADD = ["steps", "activeKcal", "basalKcal", "walkRunDist", "exerciseMin", "dietKcal", "dietProtein", "cycleDist", "swimDist", "flights"];
function num(x: any): number | undefined { if (x == null || Array.isArray(x)) return undefined; const n = typeof x === "object" ? x.qty : x; const v = Number(n); return Number.isFinite(v) ? v : undefined; }
function kcal(v: number, unit?: string) { return unit && unit.toLowerCase() === "kj" ? v / 4.184 : v; }
const r2 = (v: number) => Math.round(v * 100) / 100;
export function dateOf(s: string): string { return String(s).slice(0, 10); }
// Apple Health hands distances over in whatever the phone is set to. The hub shows miles, and yards for swims.
function miles(v: number, u = "") { u = u.toLowerCase(); return u === "km" ? v * 0.621371 : u === "m" ? v / 1609.344 : u === "yd" ? v / 1760 : v; }
function yards(v: number, u = "") { u = u.toLowerCase(); return u === "km" ? v * 1093.613 : u === "m" ? v * 1.093613 : u === "mi" ? v * 1760 : v; }
const ms = (s: any) => Date.parse(String(s || "").replace(" ", "T").replace(/ ([+-]\d{2})(\d{2})$/, "$1:$2"));

export function parsePayload(body: any) {
  const root = body?.data ?? body ?? {};
  const byDate = new Map<string, { metrics: Record<string, Metric>; workouts: Workout[] }>();
  const slot = (d: string) => { if (!byDate.has(d)) byDate.set(d, { metrics: {}, workouts: [] }); return byDate.get(d)!; };
  let seen = 0;
  for (const m of root.metrics || []) {
    const key = KEEP[m.name]; if (!key) continue;
    const additive = ADD.includes(key); // summed within a day when the export isn't grouped by day
    for (const p of m.data || []) {
      const d = dateOf(p.date || p.sleepEnd || p.inBedEnd || ""); if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d < "2000-01-01") continue;
      const s = slot(d);
      if (key === "sleep") {
        const hrs = num(p.totalSleep) ?? num(p.asleep) ?? ((num(p.core) || 0) + (num(p.deep) || 0) + (num(p.rem) || 0) || undefined);
        if (hrs === undefined || hrs <= 0) continue;
        seen++;
        s.metrics.sleep = { value: r2(hrs), unit: "hr", extra: { deep: r2(num(p.deep) || 0), rem: r2(num(p.rem) || 0), core: r2(num(p.core) || 0), awake: r2(num(p.awake) || 0), inBed: r2(num(p.inBed) || 0) } };
        continue;
      }
      let v = num(p.qty) ?? num(p.Avg) ?? num(p.avg); if (v === undefined) continue;
      seen++;
      if (key.endsWith("Kcal")) v = kcal(v, m.units);
      if (key === "bodyFat" && v <= 1) v *= 100; // some sources report a fraction
      const prev = s.metrics[key];
      const met: Metric = { value: r2(additive && prev ? prev.value + v : v), unit: key.endsWith("Kcal") ? "kcal" : m.units };
      if (key === "hr") { const lo = num(p.Min) ?? num(p.min), hi = num(p.Max) ?? num(p.max); if (lo !== undefined && hi !== undefined) met.extra = { min: Math.round(lo), max: Math.round(hi) }; }
      s.metrics[key] = met;
    }
  }
  for (const w of root.workouts || []) {
    const d = dateOf(w.start || ""); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
    seen++;
    const name = String(w.name || "Workout"), swim = sportOfName(name) === "Swim";
    const dur = num(w.duration), span = (ms(w.end) - ms(w.start)) / 60000;
    const durationMin = dur !== undefined ? dur / 60 : Number.isFinite(span) ? span : 0;
    const energy = num(w.activeEnergyBurned) !== undefined ? w.activeEnergyBurned : w.totalEnergy;
    const e = num(energy), dist = num(w.distance), du = w.distance?.units, el = num(w.elevationUp);
    const out: Workout = { id: String(w.id || `${name}-${w.start}`), name, start: String(w.start), durationMin: Math.round(durationMin) };
    if (dist) { out.distance = swim ? Math.round(yards(dist, du)) : r2(miles(dist, du)); out.distanceUnit = swim ? "yd" : "mi"; }
    if (e) out.kcal = Math.round(kcal(e, energy?.units));
    const ah = num(w.avgHeartRate) ?? num(w.heartRate?.avg), mh = num(w.maxHeartRate) ?? num(w.heartRate?.max);
    if (ah) out.avgHr = Math.round(ah); if (mh) out.maxHr = Math.round(mh);
    if (el) out.elevFt = Math.round(String(w.elevationUp?.units || "m").toLowerCase() === "ft" ? el : el * 3.28084);
    if (w.location) out.indoor = /indoor/i.test(String(w.location));
    slot(d).workouts.push(out);
  }
  return { byDate, seen };
}

export function mergeDay(cur: DayDoc, inc: { metrics: Record<string, Metric>; workouts: Workout[] }): DayDoc {
  const ids = new Map(cur.workouts.map((w) => [w.id, w]));
  for (const w of inc.workouts) ids.set(w.id, w);
  return { date: cur.date, metrics: { ...cur.metrics, ...inc.metrics }, workouts: [...ids.values()].sort((a, b) => a.start.localeCompare(b.start)) };
}
