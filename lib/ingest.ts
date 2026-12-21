import { parsePayload, mergeDay } from "./health";
import { updateJson, writeJson } from "./store";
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
  if (years.size) await updateJson<{ years: string[] }>("y/index.json", { years: [] }, (ix) => ({ years: [...new Set([...ix.years, ...years.keys()])].sort() }));
  const all = [...byDate.keys()].sort();
  // A file upload arrives one year at a time. Its last piece carries the totals for the whole file, so Setup reports the load and not just the final year.
  if (via === "phone" || whole) await writeJson("raw/latest.json", { receivedAt: new Date().toISOString(), days: all.slice(-14), first: whole?.first || all[0], last: whole?.last || all[all.length - 1], points: whole?.points ?? seen, via });
  return { days: byDate.size, points: seen, years: [...years.keys()].sort() };
}
