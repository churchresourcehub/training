import plan from "./plan.json";
import type { Workout } from "./types";
export type Session = { week: number; date: string; day: string; sport: string; min: number; text: string };
export const SESSIONS: Session[] = (plan as any).rows.map((r: any[]) => ({ week: r[0], date: r[1], day: r[2], sport: r[3], min: r[4], text: r[5] }));
export const WEEKS = (plan as any).summ.map((s: any[]) => ({ week: s[0], start: s[1], phase: s[2], kind: s[3], core: s[4], opt: s[5], note: s[8] }));
export function weekOf(date: string) { return [...WEEKS].reverse().find((w: any) => w.start <= date) || null; }
export function sportOf(w: Workout): string {
  const n = w.name.toLowerCase();
  if (n.includes("swim")) return "Swim";
  if (n.includes("cycl") || n.includes("bike") || n.includes("biking")) return "Bike";
  if (n.includes("run")) return "Run";
  if (n.includes("strength") || n.includes("functional") || n.includes("core")) return "Strength";
  return "Other";
}
export function matchDay(date: string, workouts: Workout[]) {
  const planned = SESSIONS.filter((s) => s.date === date && s.sport !== "Off");
  const done = new Set<string>(workouts.map(sportOf));
  return planned.map((s) => ({ ...s, done: s.sport === "Brick" ? done.has("Bike") && done.has("Run") : s.sport === "RACE" ? workouts.length > 0 : done.has(s.sport) }));
}
