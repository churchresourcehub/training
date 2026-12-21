import { loadHistory, configStatus } from "@/lib/data";
import { today, addDays } from "@/lib/dates";
import { sportOf } from "@/lib/plan";
import HistoryClient, { type Hist } from "./client";
export const dynamic = "force-dynamic";

const KEYS = ["weight", "bodyFat", "leanMass", "bmi", "restingHr", "hrv", "sleep", "vo2max", "steps"];
const idx = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000);

// A scale reading far from the others taken that month is a bad reading (wet feet, someone else on the scale), not a change in you.
function despike(pts: [number, number][], rel: number) {
  return pts.filter((p) => { const nb = pts.filter((q) => Math.abs(q[0] - p[0]) <= 30).map((q) => q[1]).sort((a, b) => a - b); if (nb.length < 3) return true;
    const med = nb[Math.floor(nb.length / 2)]; return Math.abs(p[1] - med) <= med * rel; });
}
const SPIKE: Record<string, number> = { weight: 0.06, bodyFat: 0.25, leanMass: 0.06, bmi: 0.06 };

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
