import { parsePayload, mergeDay } from "./health";
import { readJson, updateJson, writeJson } from "./store";
import type { YearDoc } from "./types";
// Shared by the phone's automatic export and the file upload on Setup. One write per calendar year touched.
export async function ingestPayload(body: any, via: "phone" | "upload", whole?: { points: number; first: string; last: string }) {
  const { byDate, seen } = parsePayload(body);
  const years = new Map<string, string[]>();
  for (const d of byDate.keys()) { const y = d.slice(0, 4); years.set(y, [...(years.get(y) || []), d]); }
  for (const [year, dates] of years) {
    await updateJson<YearDoc>(`y/${year}.json`, { year, days: {} }, (doc) => {
      for (const d of dates) doc.days[d] = mergeDay(doc.days[d] || { date: d, metrics: {}, workouts: [] }, byDate.get(d)!);
      return doc;
    });
  }
  if (years.size) { // the list of years only changes when a new year shows up, so most syncs skip this write
    const ix = (await readJson<{ years: string[] }>("y/index.json")).data;
    if (![...years.keys()].every((y) => ix?.years.includes(y))) await updateJson<{ years: string[] }>("y/index.json", { years: [] }, (cur) => ({ years: [...new Set([...cur.years, ...years.keys()])].sort() }));
  }
  const all = [...byDate.keys()].sort();
  // A file upload arrives one year at a time. Its last piece carries the totals for the whole file, so Setup reports the load and not just the final year.
  if (via === "phone" || whole) await writeJson("raw/latest.json", { receivedAt: new Date().toISOString(), days: all.slice(-14), first: whole?.first || all[0], last: whole?.last || all[all.length - 1], points: whole?.points ?? seen, via });
  if (via === "phone") await writeJson(`raw/${(body?.data ?? body)?.workouts && !((body?.data ?? body)?.metrics || []).length ? "workouts" : "metrics"}.json`, describe(body));
  return { days: byDate.size, points: seen, years: [...years.keys()].sort() };
}

// What one phone export carried: which metrics, how many workouts, and which apps the data came from.
// Setup shows the latest of each kind, so a missing source (Garmin's app is "Connect") is visible at a glance.
function describe(body: any) {
  const root = body?.data ?? body ?? {};
  const sources = new Set<string>(), names: string[] = [];
  const add = (v: any) => String(v || "").split("|").map((x) => x.trim()).filter(Boolean).forEach((x) => sources.add(x));
  for (const m of root.metrics || []) { if (!m?.name) continue; names.push(m.name); for (const p of m.data || []) add(p.source); }
  for (const w of root.workouts || []) add(w.source || w.sourceName);
  return { at: new Date().toISOString(), metrics: names, workouts: (root.workouts || []).length, sources: [...sources].sort().slice(0, 20) };
}
