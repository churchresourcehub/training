// A scale reading far from the others taken that month is a bad reading (wet feet, someone else on the scale), not a change in you.
export function despike(pts: [number, number][], rel: number) {
  return pts.filter((p) => { const nb = pts.filter((q) => Math.abs(q[0] - p[0]) <= 30).map((q) => q[1]).sort((a, b) => a - b); if (nb.length < 3) return true;
    const med = nb[Math.floor(nb.length / 2)]; return Math.abs(p[1] - med) <= med * rel; });
}
export const SPIKE: Record<string, number> = { weight: 0.06, bodyFat: 0.25, leanMass: 0.06, bmi: 0.06 };

// Apple Health often holds the same workout twice (the watch and Garmin Connect both write it), and a triathlon
// arrives as one wrapper workout plus its legs. Counting all of that doubles the hours, so the record is tidied on the way out of storage.
import { sportOfName } from "./sport";
type Wk = { name: string; start: string; durationMin: number; distance?: number; distanceUnit?: string; avgHr?: number; maxHr?: number; kcal?: number; elevFt?: number; splits?: unknown; load?: number; te?: number; place?: string; steps?: number };
const at = (s: string) => Date.parse(String(s || "").replace(" ", "T").replace(/ ([+-]\d{2})(\d{2})$/, "$1:$2"));
const group = (w: Wk & { kind?: string }) => w.kind || sportOfName(w.name);
export function tidyWorkouts<T extends Wk>(ws: T[]): T[] {
  if (ws.length < 2) return ws;
  // Workouts typed in by hand carry a placeholder time, so the time-based checks below would misread them. They are kept as entered.
  const hand = ws.filter((w) => (w as any).src === "hand");
  if (hand.length) return [...tidyWorkouts(ws.filter((w) => (w as any).src !== "hand")), ...hand];
  const rich = (w: T) => (w.load ? 6 : 0) + (/^other$/i.test(w.name) ? 0 : 4) + (w.splits ? 2 : 0) + (w.distance ? 1 : 0) + (w.avgHr ? 1 : 0) + (w.kcal ? 1 : 0);
  const span = (w: Wk) => [at(w.start), at(w.start) + w.durationMin * 60000];
  const kept: T[] = [];
  for (const w of [...ws].sort((a, b) => rich(b) - rich(a) || b.durationMin - a.durationMin)) {
    const [a0, a1] = span(w);
    // The same session recorded twice: the two cover mostly the same minutes and run about as long.
    const twin = kept.find((k) => { const [b0, b1] = span(k); const over = Math.min(a1, b1) - Math.max(a0, b0), short = Math.min(k.durationMin, w.durationMin) * 60000;
      if ((Math.abs(b0 - a0) <= 120000 || over >= 0.7 * short) && Math.abs(k.durationMin - w.durationMin) <= Math.max(3, 0.25 * Math.max(k.durationMin, w.durationMin))) return true;
      // Two devices started together on the same kind of session and one stopped early or paused: still one session.
      if (Math.abs(b0 - a0) <= 120000 && group(k) === group(w)) return true;
      // The same session filed under two clocks: identical length and distance, starts a whole number of hours apart (a time zone or daylight-saving slip).
      const hrs = Math.abs(b0 - a0) / 3600000, sameDist = !k.distance || !w.distance || Math.abs(k.distance - w.distance) <= 0.03 * Math.max(k.distance, w.distance);
      return hrs >= 0.9 && hrs <= 4.1 && Math.abs(hrs - Math.round(hrs)) <= 0.04 && Math.abs(k.durationMin - w.durationMin) <= 1 && w.durationMin >= 10 && sameDist && !!(k.distance || w.distance); });
    if (!twin) { kept.push({ ...w }); continue; }
    // Keep the richer copy, and take from the other whatever it alone recorded (the watch's mile splits, Garmin's load).
    for (const k of ["splits", "distance", "distanceUnit", "avgHr", "maxHr", "kcal", "elevFt", "load", "te", "place", "steps"] as const) if ((twin as any)[k] == null && (w as any)[k] != null) (twin as any)[k] = (w as any)[k];
  }
  const out = kept.filter((c) => {
    const a = at(c.start) - 120000, b = at(c.start) + c.durationMin * 60000 + 120000;
    const legs = kept.filter((w) => w !== c && w.durationMin < c.durationMin && at(w.start) >= a && at(w.start) <= b);
    if ((c as any).kind === "Multi" && legs.length) return false; // Garmin's multisport record, when its legs are here too
    return !(legs.length >= 2 && legs.reduce((s, w) => s + w.durationMin, 0) >= 0.6 * c.durationMin); // a wrapper around its own legs
  });
  return out.sort((x, y) => at(x.start) - at(y.start));
}

// Garmin's own daily numbers are stored beside Apple Health's, never over them. On the way out of storage they fill the gaps:
// the watch counts steps the phone in a pocket misses, and for months Garmin was the only thing recording sleep and resting heart rate.
type Mt = Record<string, { value: number; unit?: string; extra?: Record<string, number> }>;
export function fillFromGarmin(m: Mt) {
  const g = (k: string) => m[`x:garmin_${k}`]?.value;
  const steps = g("steps"); if (steps && steps > (m.steps?.value || 0)) m.steps = { value: steps, unit: "count" };
  const fill = (key: string, v: number | undefined, unit: string) => { if (v != null && v > 0 && !m[key]) m[key] = { value: v, unit }; };
  fill("restingHr", g("resting_hr"), "count/min"); fill("activeKcal", g("active_kcal"), "kcal"); fill("weight", g("weight"), "lb"); fill("vo2max", g("vo2max"), "");
  const sl = g("sleep_h"); if (sl && sl > 0 && !m.sleep) m.sleep = { value: sl, unit: "hr", extra: { deep: g("sleep_deep_h") || 0, rem: g("sleep_rem_h") || 0, core: g("sleep_light_h") || 0, awake: g("sleep_awake_h") || 0, inBed: 0 } };
}

// A day's totals can never be smaller than what its own workouts add up to. On race days the phone stayed in a bag and the
// daily tracker wasn't worn, so the day says half a mile while the workouts hold a marathon. This lifts the day to match.
export function settleDay(d: { metrics: Mt; workouts: (Wk & { kind?: string })[] }) {
  d.workouts = tidyWorkouts(d.workouts);
  const m = d.metrics; fillFromGarmin(m);
  const sum = (pick: (w: Wk & { kind?: string }) => number | undefined, groups?: string[]) => d.workouts.filter((w) => !groups || groups.includes(group(w))).reduce((a, w) => a + (pick(w) || 0), 0);
  const lift = (key: string, v: number, unit: string, round = (x: number) => Math.round(x * 100) / 100) => { if (v > (m[key]?.value || 0)) m[key] = { ...(m[key] || {}), value: round(v), unit }; };
  lift("walkRunDist", sum((w) => (w.distanceUnit === "mi" ? w.distance : 0), ["Run", "Walk"]), "mi");
  lift("cycleDist", sum((w) => (w.distanceUnit === "mi" ? w.distance : 0), ["Bike"]), "mi");
  lift("swimDist", sum((w) => (w.distanceUnit === "yd" ? w.distance : 0), ["Swim"]), "yd", Math.round);
  lift("steps", sum((w) => w.steps), "count", Math.round);
  lift("exerciseMin", sum((w) => w.durationMin), "min", Math.round);
  const wk = sum((w) => w.kcal); lift("activeKcal", wk, "kcal", Math.round);
  // Whole-day burn is movement plus resting burn. It is only shown when the resting part is known.
  const g = (k: string) => m[`x:garmin_${k}`]?.value, act = m.activeKcal?.value, gt = g("total_kcal"), ga = g("active_kcal");
  const rest = m.basalKcal?.value || (gt && ga && gt - ga > 800 ? gt - ga : undefined);
  if (act && rest) m.totalKcal = { value: Math.round(act + rest), unit: "kcal" };
}
