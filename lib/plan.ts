import plan from "./plan.json";
import type { Workout, DayLog } from "./types";
export type Session = { week: number; date: string; day: string; sport: string; min: number; text: string };
export const ALL: Session[] = (plan as any).rows.map((r: any[]) => ({ week: r[0], date: r[1], day: r[2], sport: r[3], min: r[4], text: r[5] }));
export const SESSIONS = ALL.filter((s) => s.sport !== "Off" && s.sport !== "Optional");
export const WEEKS: { week: number; start: string; phase: string; kind: string; core: number; note: string }[] =
  (plan as any).summ.map((s: any[]) => ({ week: s[0], start: s[1], phase: String(s[2]).replace(/^\d /, ""), kind: s[3], core: s[4], note: s[8] }));
export const PLAN_START = WEEKS[0].start;
export const RACES = [
  { name: "Tri Montgomery", kind: "Sprint", date: "2027-05-01", color: "var(--swim)" },
  { name: "Brett Robinson", kind: "Olympic", date: "2027-09-11", color: "var(--run)" },
  { name: "Augusta 70.3", kind: "Decide by Jun 1", date: "2027-09-26", color: "var(--mute)" },
];
export const SEASON_END = "2027-09-26";
export function weekOf(date: string) { return [...WEEKS].reverse().find((w) => w.start <= date) || null; }
export function dayPlan(date: string) { return ALL.filter((s) => s.date === date); }
export function isOptionalDay(date: string) { return ALL.some((s) => s.date === date && s.sport === "Optional"); }
export function sportOf(w: Workout): string {
  const n = w.name.toLowerCase();
  if (n.includes("swim")) return "Swim";
  if (n.includes("cycl") || n.includes("bike") || n.includes("biking") || n.includes("ride")) return "Bike";
  if (n.includes("run")) return "Run";
  if (n.includes("strength") || n.includes("functional") || n.includes("core")) return "Strength";
  if (n.includes("hiit") || n.includes("interval")) return "HIIT";
  if (n.includes("yoga") || n.includes("stretch") || n.includes("flexib") || n.includes("pilates") || n.includes("cool")) return "Stretch";
  return "Other";
}
export function color(sport: string) {
  return ({ Swim: "var(--swim)", Bike: "var(--bike)", Run: "var(--run)", Brick: "var(--bike)", RACE: "var(--foam)", Strength: "var(--lift)", HIIT: "var(--rest)", Stretch: "var(--fuel)" } as Record<string, string>)[sport] || "var(--lift)";
}
export function label(sport: string) { return sport === "RACE" ? "Race" : sport === "Bike" ? "Ride" : sport; }

export type Report = Session & { status: "done" | "missed" | "today" | "upcoming"; actualMin?: number; distance?: number; distanceUnit?: string; avgHr?: number; kcal?: number; verdict?: string; manual?: boolean };
// Compare one planned session with what actually got recorded that day.
export function report(s: Session, workouts: Workout[], log: DayLog | null, todayStr: string): Report {
  const want = s.sport === "Brick" ? ["Bike", "Run"] : s.sport === "RACE" ? null : [s.sport];
  const hits = workouts.filter((w) => (want ? want.includes(sportOf(w)) : true));
  const manual = !!log?.manual?.includes(s.sport);
  if (hits.length) {
    const actualMin = hits.reduce((a, w) => a + w.durationMin, 0);
    const distance = hits.reduce((a, w) => a + (w.distance || 0), 0) || undefined;
    const hrs = hits.filter((w) => w.avgHr); const avgHr = hrs.length ? Math.round(hrs.reduce((a, w) => a + (w.avgHr || 0) * w.durationMin, 0) / hrs.reduce((a, w) => a + w.durationMin, 0)) : undefined;
    const kcal = hits.reduce((a, w) => a + (w.kcal || 0), 0) || undefined;
    const diff = Math.round(actualMin - s.min);
    const verdict = s.sport === "RACE" ? "Race day done" : Math.abs(diff) <= Math.max(3, s.min * 0.1) ? "Right on plan" : diff < 0 ? `${-diff} min short of plan` : `${diff} min over plan`;
    return { ...s, status: "done", actualMin, distance, distanceUnit: hits.find((w) => w.distanceUnit)?.distanceUnit, avgHr, kcal, verdict };
  }
  if (manual) return { ...s, status: "done", actualMin: s.min, verdict: "Marked done by hand", manual: true };
  return { ...s, status: s.date < todayStr ? "missed" : s.date === todayStr ? "today" : "upcoming" };
}
