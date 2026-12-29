import { readJson } from "./store";
import { loadHealth } from "./data";
import { movesOf } from "./challenge";
import { pathFor, type Person } from "./people";
import { GOAL, goalsOf, shareOf, type GoalKey } from "./share";
import type { FoodDoc, MovesDoc } from "./types";

// The daily sunrise: how far each of someone's goals has come today. The sun is as high as the average, and a full sun is every goal met.
export type Goal = { key: GoalKey; name: string; color: string; have: number; need: number; frac: number; done: boolean };
export type Sun = { goals: Goal[]; hidden: string[]; frac: number; full: boolean };

export async function sunOf(p: Person, date: string, as: "self" | "friend"): Promise<Sun> {
  const share = shareOf(p), g = goalsOf(p), keys = (Object.keys(GOAL) as GoalKey[]).filter((k) => g[k] > 0);
  const open = keys.filter((k) => as === "self" || share[GOAL[k].cat]);
  const want = (k: GoalKey) => open.includes(k);
  const [days, extra, food] = await Promise.all([
    want("steps") || want("min") ? loadHealth([date], p.id) : [null],
    want("min") ? readJson<MovesDoc>(pathFor(p.id, "moves.json")).then((r) => r.data?.days || {}) : ({} as MovesDoc["days"]),
    want("meals") ? readJson<FoodDoc>(pathFor(p.id, `food/${date}.json`)).then((r) => r.data?.entries.length || 0) : 0,
  ]);
  const m = movesOf(days[0], extra[date]), have = { steps: m.steps, min: m.min, meals: food };
  const goals = open.map((k) => ({ key: k, name: GOAL[k].name, color: GOAL[k].color, have: have[k], need: g[k], frac: Math.min(1, have[k] / g[k]), done: have[k] >= g[k] }));
  // A friend with any goal hidden never gets a "full sun", because that alone would tell you the hidden goal was met.
  const hidden = keys.filter((k) => !open.includes(k)).map((k) => GOAL[k].name);
  return { goals, hidden, frac: goals.length ? goals.reduce((a, x) => a + x.frac, 0) / goals.length : 0, full: goals.length > 0 && !hidden.length && goals.every((x) => x.done) };
}
