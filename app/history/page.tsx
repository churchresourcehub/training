import { loadHistory, configStatus } from "@/lib/data";
import { today, addDays } from "@/lib/dates";
import { sportOf } from "@/lib/plan";
import { despike, SPIKE } from "@/lib/clean";
import HistoryClient, { type Hist } from "./client";
export const dynamic = "force-dynamic";

const KEYS = ["weight", "bodyFat", "leanMass", "bmi", "restingHr", "hrv", "sleep", "vo2max", "steps", "totalKcal", "x:garmin_load_acute", "x:garmin_training_readiness", "x:garmin_body_battery_high", "x:garmin_stress_avg"];
const idx = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000);

export default async function History() {
  if (!configStatus().blob) return <main className="shell"><div className="panel"><h1 className="head">Storage isn't connected yet</h1></div></main>;
  const t = today();
  const all = (await loadHistory()).filter((d) => d.date <= t);
  if (!all.length) return (<main className="shell">
    <div className="dayhead"><div><h1>History</h1><div className="when">Nothing on record yet.</div></div></div>
    <section className="panel"><h2 className="head">Load your history</h2>
      <p className="mute" style={{ marginTop: 8, maxWidth: 560 }}>Years of Apple Health data can be loaded in one go from an export file. <a className="link" href="/setup">Open Setup</a> and use "Load your history".</p></section></main>);
  const start = all[0].date;
  const series: Hist["series"] = Object.fromEntries(KEYS.map((k) => [k, []]));
  const workouts: Hist["workouts"] = [];
  for (const d of all) { const i = idx(start, d.date);
    for (const k of KEYS) { const v = d.metrics[k]?.value; if (v != null && Number.isFinite(v) && v > (k === "sleep" ? 2 : 0)) series[k].push([i, v]); }
    for (const w of d.workouts) workouts.push([i, sportOf(w), w.durationMin, w.distance || 0]); }
  for (const k of Object.keys(SPIKE)) series[k] = despike(series[k], SPIKE[k]);
  const h: Hist = { start, today: t, span: idx(start, t) + 1, series, workouts };
  return <main className="shell"><HistoryClient h={h} /></main>;
}
