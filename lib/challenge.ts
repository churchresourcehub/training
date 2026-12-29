import { readJson } from "./store";
import { loadHealth } from "./data";
import { loadPeople, nameOf, shade, pathFor, type Person } from "./people";
import { sportOf } from "./plan";
import { addDays, mondayOf, lastNDays } from "./dates";
import { EVERYTHING, shareOf, type Share } from "./share";
import type { DayDoc, MovesDoc } from "./types";

// Everything the group sees is worked out here, from two shared things only: steps, and how many workouts for how long.
export type Kind = "steps" | "days" | "workouts" | "minutes";
export type Challenge = { id: string; title: string; kind: Kind; target: number; daily?: number; together: boolean; start: string; end: string; by: string; joined: string[] };
export type ChallengeDoc = { items: Challenge[] };
export const CH_FILE = "shared/challenges.json";
export const UNIT: Record<Kind, string> = { steps: "steps", days: "days", workouts: "workouts", minutes: "minutes" };
export const STEP_DAY = 8000; // a day counts as a move day with this many steps, or any workout

export type Move = { steps: number; n: number; min: number };
type Log = Record<string, Move>;
const none: Move = { steps: 0, n: 0, min: 0 };

// Short scraps are mis-taps, and a watch files every stroll as a walk, so a walk needs 20 minutes to count as a workout.
export function movesOf(day: DayDoc | null, extra: Move | { n: number; min: number } | undefined, s: Share = EVERYTHING): Move {
  const ws = s.workouts ? (day?.workouts || []).filter((w) => w.durationMin >= (sportOf(w) === "Walk" ? 20 : 10)) : [], x = s.workouts ? extra : undefined;
  return { steps: s.steps ? Math.round(day?.metrics.steps?.value || 0) : 0, n: ws.length + (x?.n || 0), min: ws.reduce((a, w) => a + w.durationMin, 0) + (x?.min || 0) };
}
export async function loadMoves(p: Person, dates: string[], s: Share): Promise<Log> {
  if (!s.steps && !s.workouts) return {};
  const [days, extra] = await Promise.all([loadHealth(dates, p.id).catch(() => dates.map(() => null)), readJson<MovesDoc>(pathFor(p.id, "moves.json")).then((r) => r.data?.days || {}).catch(() => ({} as MovesDoc["days"]))]);
  const out: Log = {};
  dates.forEach((d, i) => {
    const m = movesOf(days[i], extra[d], s);
    if (m.steps || m.n) out[d] = m;
  });
  return out;
}
export const moved = (m?: Move) => !!m && (m.n > 0 || m.steps >= STEP_DAY);
export function total(log: Log, from: string, to: string): Move { const t = { ...none }; for (const [d, m] of Object.entries(log)) if (d >= from && d <= to) { t.steps += m.steps; t.n += m.n; t.min += m.min; } return t; }

// Today still being empty doesn't break a streak. It only stops growing.
export function dayStreak(log: Log, today: string) { let d = moved(log[today]) ? today : addDays(today, -1), n = 0; while (moved(log[d])) { n++; d = addDays(d, -1); } return n; }
export function weekStreak(log: Log, today: string) { let w = mondayOf(today), n = 0; const ok = (s: string) => total(log, s, addDays(s, 6)).n >= 3; if (!ok(w)) w = addDays(w, -7); while (ok(w)) { n++; w = addDays(w, -7); } return n; }

// Badges start fresh each year, and the first year opens January 1, so nobody walks in with a head start.
export const seasonStart = (today: string) => (today < "2027-01-01" ? "2027-01-01" : `${today.slice(0, 4)}-01-01`);
export type Badge = { id: string; name: string; how: string; have: number; need: number; on?: string };
export function badges(log: Log, today: string): Badge[] {
  const from = seasonStart(today), ds = Object.keys(log).filter((d) => d >= from && d <= today).sort();
  let steps = 0, n = 0, min = 0, run = 0, best = 0, bestSteps = 0, prev = "", weekN: Record<string, { n: number; steps: number }> = {}, mondays = 0;
  const at: Record<string, string> = {}, hit = (id: string, ok: boolean, d: string) => { if (ok && !at[id]) at[id] = d; };
  for (const d of ds) { const m = log[d]; steps += m.steps; n += m.n; min += m.min; bestSteps = Math.max(bestSteps, m.steps);
    if (moved(m)) { run = prev && addDays(prev, 1) === d ? run + 1 : 1; prev = d; best = Math.max(best, run); if (mondayOf(d) === d) mondays++; }
    const w = (weekN[mondayOf(d)] ||= { n: 0, steps: 0 }); w.n += m.n; w.steps += m.steps;
    hit("first", n >= 1, d); hit("ten", m.steps >= 10000, d); hit("big", m.steps >= 20000, d); hit("w50", w.steps >= 50000, d); hit("s7", run >= 7, d); hit("s30", run >= 30, d); hit("wk4", w.n >= 4, d);
    hit("n25", n >= 25, d); hit("n100", n >= 100, d); hit("h50", min >= 3000, d); hit("mon", mondays >= 10, d); hit("mil", steps >= 1e6, d); }
  const wk = Object.values(weekN), top = (k: "n" | "steps") => Math.max(0, ...wk.map((x) => x[k]));
  const b = (id: string, name: string, how: string, have: number, need: number): Badge => ({ id, name, how, have: Math.min(have, need), need, on: at[id] });
  return [b("first", "Off the couch", "Do your first workout", n, 1), b("ten", "Five figures", "10,000 steps in a day", bestSteps, 10000), b("mon", "Never miss a Monday", "Move on 10 Mondays", mondays, 10), b("s7", "Full week", "Move 7 days in a row", best, 7),
    b("wk4", "Regular", "4 workouts in a week", top("n"), 4), b("w50", "Long way round", "50,000 steps in a week", top("steps"), 50000), b("big", "Big day out", "20,000 steps in a day", bestSteps, 20000), b("n25", "Habit", "25 workouts", n, 25),
    b("s30", "Unbroken", "Move 30 days in a row", best, 30), b("h50", "Fifty hours", "50 hours of workouts", Math.floor(min / 60), 50), b("n100", "Hundred club", "100 workouts", n, 100), b("mil", "Million", "1,000,000 steps", steps, 1e6)];
}

export function scoreOf(c: Challenge, log: Log, today: string): number {
  const to = c.end < today ? c.end : today; if (to < c.start) return 0;
  if (c.kind === "days") return Object.entries(log).filter(([d, m]) => d >= c.start && d <= to && m.steps >= (c.daily || STEP_DAY)).length;
  const t = total(log, c.start, to); return c.kind === "steps" ? t.steps : c.kind === "workouts" ? t.n : t.min;
}
export type Member = { id: string; name: string; color: string; share: Share; log: Log };
// You always see your own numbers in full. Everyone else's are cut down to what they share.
export async function loadGroup(today: string, viewer: string): Promise<Member[]> {
  const people = (await loadPeople()).filter((p) => p.joined), dates = lastNDays(400, today);
  return Promise.all(people.map(async (p) => ({ id: p.id, name: nameOf(p), color: shade(p.color), share: shareOf(p), log: await loadMoves(p, dates, p.id === viewer ? EVERYTHING : shareOf(p)) })));
}
