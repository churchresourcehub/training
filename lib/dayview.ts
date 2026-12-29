import { loadDays, loadHealth, loadSettings } from "./data";
import { addDays, lastNDays, today } from "./dates";
import { SESSIONS, report, sportOf, type Report } from "./plan";
import type { DayDoc } from "./types";

// What the day page shows for each number, in this order.
export const METRICS: { key: string; label: string; unit: string; digits: number; sparse?: boolean }[] = [
  { key: "weight", label: "Weight", unit: "lb", digits: 1, sparse: true }, { key: "bodyFat", label: "Body fat", unit: "%", digits: 1, sparse: true },
  { key: "leanMass", label: "Lean mass", unit: "lb", digits: 1, sparse: true }, { key: "bmi", label: "BMI", unit: "", digits: 1, sparse: true },
  { key: "waist", label: "Waist", unit: "in", digits: 1, sparse: true },
  { key: "sleep", label: "Sleep", unit: "h", digits: 1 }, { key: "restingHr", label: "Resting heart rate", unit: "bpm", digits: 0 },
  { key: "hrv", label: "Heart rate variability", unit: "ms", digits: 0 }, { key: "vo2max", label: "VO2 max", unit: "", digits: 1, sparse: true },
  { key: "hr", label: "Average heart rate", unit: "bpm", digits: 0 }, { key: "walkHr", label: "Walking heart rate", unit: "bpm", digits: 0 },
  { key: "respRate", label: "Breathing rate", unit: "per min", digits: 1 }, { key: "hrRecovery", label: "Heart rate recovery", unit: "bpm", digits: 0, sparse: true },
  { key: "totalKcal", label: "Calories burned, whole day", unit: "kcal", digits: 0 }, { key: "steps", label: "Steps", unit: "", digits: 0 }, { key: "exerciseMin", label: "Exercise minutes", unit: "min", digits: 0 },
  { key: "activeKcal", label: "Active calories", unit: "kcal", digits: 0 }, { key: "basalKcal", label: "Resting calories", unit: "kcal", digits: 0 },
  { key: "walkRunDist", label: "Walking and running", unit: "mi", digits: 1 }, { key: "cycleDist", label: "Cycling", unit: "mi", digits: 1 },
  { key: "swimDist", label: "Swimming", unit: "yd", digits: 0 }, { key: "flights", label: "Flights climbed", unit: "", digits: 0 },
  // Garmin's own scores
  { key: "x:garmin_training_readiness", label: "Training readiness", unit: "of 100", digits: 0 }, { key: "x:garmin_body_battery_high", label: "Body Battery, high", unit: "", digits: 0 },
  { key: "x:garmin_body_battery_low", label: "Body Battery, low", unit: "", digits: 0 }, { key: "x:garmin_stress_avg", label: "Stress, day average", unit: "of 100", digits: 0 },
  { key: "x:garmin_sleep_score", label: "Sleep score", unit: "of 100", digits: 0 }, { key: "x:garmin_load_acute", label: "Training load, last 7 days", unit: "", digits: 0 },
  { key: "x:garmin_load_chronic", label: "Training load, 4-week norm", unit: "", digits: 0, sparse: true }, { key: "x:garmin_intensity_min", label: "Intensity minutes", unit: "min", digits: 0 },
];
export const GARMIN_KEYS = METRICS.filter((m) => m.key.startsWith("x:garmin_")).map((m) => m.key);
// Garmin numbers that already show up above under their plain name, or that read badly as a bare number.
const HIDE = /^x:garmin_(steps|resting_hr|sleep_|active_kcal|total_kcal|weight|vo2max|distance_mi|floors|min_hr|max_hr|load_ratio)/;
const RACE: Record<string, string> = { "x:garmin_race_5k_s": "Predicted 5K", "x:garmin_race_10k_s": "Predicted 10K", "x:garmin_race_half_s": "Predicted half marathon", "x:garmin_race_marathon_s": "Predicted marathon" };
const clock = (sec: number) => { const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.round(sec % 60); return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`; };
export type Stat = { key: string; label: string; unit: string; digits: number; value: number; text?: string; extra?: Record<string, number>; avg30?: number; prev?: { value: number; date: string } };

// One day with enough of the days before it to say what is normal for you.
export async function dayView(date: string) {
  const t = today();
  const [[bundle], prior, settings] = await Promise.all([loadDays([date]), loadHealth(lastNDays(90, addDays(date, -1))), loadSettings()]);
  const before = prior.filter((d): d is DayDoc => !!d);
  const stats: Stat[] = [];
  for (const m of METRICS) {
    const cur = bundle.day?.metrics[m.key]; if (!cur || !Number.isFinite(cur.value)) continue;
    const s: Stat = { ...m, value: cur.value, extra: cur.extra };
    if (m.sparse) { const p = [...before].reverse().find((d) => d.metrics[m.key]); if (p) s.prev = { value: p.metrics[m.key].value, date: p.date }; }
    else { const v = before.slice(-30).map((d) => d.metrics[m.key]?.value).filter((x): x is number => x != null); if (v.length >= 5) s.avg30 = v.reduce((a, b) => a + b, 0) / v.length; }
    stats.push(s);
  }
  // Everything else Apple Health recorded that day, which the hub keeps but has no chart for.
  const pretty = (n: string) => { const t = n.replace(/^x:/, "").replace(/_/g, " "); return t.charAt(0).toUpperCase() + t.slice(1); };
  const unitOf = (u = "") => (u === "count" ? "" : u === "count/min" ? "per min" : u === "dBASPL" ? "dB" : u);
  const others: Stat[] = Object.entries(bundle.day?.metrics || {}).filter(([k, m]) => k.startsWith("x:") && Number.isFinite(m.value) && !GARMIN_KEYS.includes(k) && !HIDE.test(k)).sort(([a], [b]) => a.localeCompare(b)).map(([k, m]) => {
    const v = before.slice(-30).map((d) => d.metrics[k]?.value).filter((x): x is number => x != null);
    if (RACE[k]) return { key: k, label: RACE[k], unit: "", digits: 0, value: m.value, text: clock(m.value) };
    return { key: k, label: pretty(k.replace("garmin_", "")), unit: unitOf(m.unit), digits: Number.isInteger(m.value) || Math.abs(m.value) >= 100 ? 0 : Math.abs(m.value) < 1 ? 2 : 1, value: m.value, avg30: v.length >= 5 ? v.reduce((a, b) => a + b, 0) / v.length : undefined };
  });
  const workouts = bundle.day?.workouts || [];
  const reports: Report[] = !settings.followPlan ? [] : SESSIONS.filter((s) => s.date === date).map((s) => report(s, workouts, bundle.log, t));
  const mins = (d: DayDoc) => d.workouts.filter((w) => sportOf(w) !== "Walk").reduce((a, w) => a + w.durationMin, 0);
  const load = { week: before.slice(-7).reduce((a, d) => a + mins(d), 0), month: before.slice(-28).reduce((a, d) => a + mins(d), 0) };
  const lastWorkout = [...before].reverse().find((d) => mins(d) > 0)?.date || null;
  return { date, bundle, stats, others, workouts, reports, before, load, lastWorkout };
}
