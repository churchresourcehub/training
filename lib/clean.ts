// A scale reading far from the others taken that month is a bad reading (wet feet, someone else on the scale), not a change in you.
export function despike(pts: [number, number][], rel: number) {
  return pts.filter((p) => { const nb = pts.filter((q) => Math.abs(q[0] - p[0]) <= 30).map((q) => q[1]).sort((a, b) => a - b); if (nb.length < 3) return true;
    const med = nb[Math.floor(nb.length / 2)]; return Math.abs(p[1] - med) <= med * rel; });
}
export const SPIKE: Record<string, number> = { weight: 0.06, bodyFat: 0.25, leanMass: 0.06, bmi: 0.06 };

// Apple Health often holds the same workout twice (the watch and Garmin Connect both write it), and a triathlon
// arrives as one wrapper workout plus its legs. Counting all of that doubles the hours, so the record is tidied on the way out of storage.
type Wk = { name: string; start: string; durationMin: number; distance?: number; avgHr?: number; kcal?: number; splits?: unknown };
const at = (s: string) => Date.parse(String(s || "").replace(" ", "T").replace(/ ([+-]\d{2})(\d{2})$/, "$1:$2"));
export function tidyWorkouts<T extends Wk>(ws: T[]): T[] {
  if (ws.length < 2) return ws;
  const rich = (w: T) => (/^other$/i.test(w.name) ? 0 : 4) + (w.splits ? 2 : 0) + (w.distance ? 1 : 0) + (w.avgHr ? 1 : 0) + (w.kcal ? 1 : 0);
  const kept: T[] = [];
  for (const w of [...ws].sort((a, b) => rich(b) - rich(a) || b.durationMin - a.durationMin)) {
    const twin = kept.some((k) => Math.abs(at(k.start) - at(w.start)) <= 120000 && Math.abs(k.durationMin - w.durationMin) <= Math.max(2, 0.2 * Math.max(k.durationMin, w.durationMin)));
    if (!twin) kept.push(w);
  }
  const out = kept.filter((c) => {
    const a = at(c.start) - 120000, b = at(c.start) + c.durationMin * 60000 + 120000;
    const inside = kept.filter((w) => w !== c && at(w.start) >= a && at(w.start) + w.durationMin * 60000 <= b);
    return !(inside.length >= 2 && inside.reduce((s, w) => s + w.durationMin, 0) >= 0.6 * c.durationMin); // a wrapper around its own legs
  });
  return out.sort((x, y) => x.start.localeCompare(y.start));
}
