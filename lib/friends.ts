import { readJson } from "./store";
import { loadHealth } from "./data";
import { loadPeople, pathFor, type Person } from "./people";
import { METRICS } from "./dayview";
import { METRIC_CAT, shareOf, type Cat } from "./share";
import { addDays, lastNDays } from "./dates";
import { sunOf } from "./sun";
import { sumTotals, SITES, type FoodDoc, type DayLog, type MeasureDoc, type Totals } from "./types";

// Everything one person can see of another goes through here. It reads a file only when its switch is on, and builds a new object
// from named fields, so a field nobody thought about is left out instead of let through.
export async function friend(viewer: string, id: string): Promise<Person | null> { return id === viewer ? null : (await loadPeople()).find((p) => p.id === id && p.joined) || null; }

export type FStat = { key: string; label: string; unit: string; digits: number; value: number; cat: Cat };
export async function friendDay(p: Person, date: string) {
  const s = shareOf(p), at = (f: string) => pathFor(p.id, f), any = s.steps || s.workouts || s.sleep || s.heart || s.body || s.measure;
  const [days, food, log, tape, sun] = await Promise.all([
    any ? loadHealth(lastNDays(60, date), p.id) : [],
    s.food ? readJson<FoodDoc>(at(`food/${date}.json`)).then((r) => r.data?.entries || []) : [],
    s.notes || s.workouts ? readJson<DayLog>(at(`log/${date}.json`)).then((r) => r.data) : null,
    s.measure ? readJson<MeasureDoc>(at("measure.json")).then((r) => r.data?.entries || []) : [],
    sunOf(p, date, "friend"),
  ]);
  const day = days[days.length - 1] || null, stats: FStat[] = [];
  for (const m of METRICS) { const cat = METRIC_CAT[m.key]; if (!cat || !s[cat]) continue; const v = day?.metrics[m.key]?.value; if (v != null && Number.isFinite(v)) stats.push({ key: m.key, label: m.label, unit: m.unit, digits: m.digits, value: v, cat }); }
  const workouts = !s.workouts ? [] : (day?.workouts || []).filter((w) => w.durationMin >= 1).map((w) => ({ id: w.id, name: w.name, min: w.durationMin, distance: w.distance, unit: w.distanceUnit, kcal: w.kcal, hr: s.heart ? w.avgHr : undefined }));
  const extras = !s.workouts ? [] : (log?.extras || []).map((x) => ({ id: x.id, name: x.name, kind: x.kind, min: x.min }));
  const meals = food.map((e) => ({ id: e.id, time: e.time, title: e.title, kcal: e.totals.kcal * (e.scale ?? 1), protein: e.totals.protein * (e.scale ?? 1), photo: !!e.photo }));
  const totals: Totals | null = meals.length ? sumTotals(food) : null;
  // The latest scale reading on or before this day, since nobody weighs in daily.
  const w = s.body ? [...days].reverse().find((d) => d?.metrics.weight) : null;
  const past = tape.filter((e) => e.date <= date).sort((a, b) => a.date.localeCompare(b.date));
  const measures = SITES.map(([k, name]) => { const e = [...past].reverse().find((x) => x.v[k] != null); return e ? { name, value: e.v[k], date: e.date } : null; }).filter((x): x is { name: string; value: number; date: string } => !!x);
  return { share: s, sun, stats, workouts, extras, meals, totals, weight: w ? { value: w.metrics.weight.value, date: w.date } : null, measures, feel: s.notes ? { feel: log?.feel, note: log?.note } : null };
}

// A photo opens for a friend only while food is shared.
export async function friendPhoto(viewer: string, of: string, id: string): Promise<string | null> {
  const p = await friend(viewer, of); return p && shareOf(p).food ? pathFor(p.id, `photos/${id}.jpg`) : null;
}
export const okDay = (d: string | undefined, today: string) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && d <= today && d >= addDays(today, -3650) ? d : today);
