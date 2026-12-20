// Sample data for local previews only. Never active in production builds.
import type { DayDoc, FoodDoc, DayLog } from "./types";
import { SESSIONS } from "./plan";
export const DEMO = process.env.NODE_ENV !== "production" && process.env.HUB_DEMO === "1";
const TODAY = process.env.HUB_DEMO_TODAY || "2027-03-11";
function rnd(seed: string) { let h = 2166136261; for (const c of seed) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; }
const dn = (d: string) => Math.round(Date.parse(d + "T12:00:00Z") / 86400000);
export function demoDay(date: string): DayDoc | null {
  if (date > TODAY) return null;
  const k = dn(TODAY) - dn(date), r = (s: string) => rnd(date + s);
  const sess = SESSIONS.filter((s) => s.date === date && !(date === TODAY) && r(s.sport) > 0.12);
  const names: Record<string, string> = { Run: "Outdoor Run", Swim: "Pool Swim", Bike: "Outdoor Cycling" };
  return { date, metrics: {
      steps: { value: Math.round(5200 + r("st") * 6200) }, activeKcal: { value: Math.round(380 + r("ak") * 520 + sess.length * 180) }, basalKcal: { value: 2010 },
      restingHr: { value: Math.round(57 + k * 0.09 + r("rh") * 3) }, hrv: { value: Math.round(46 - k * 0.1 + r("hv") * 9) },
      sleep: { value: 6.1 + r("sl") * 1.9 }, ...(r("wt") > 0.35 ? { weight: { value: Math.round((216.4 + k * 0.12 + (r("w2") - 0.5) * 1.4) * 10) / 10 } } : {}) },
    workouts: sess.map((s) => ({ id: date + s.sport, name: names[s.sport] || s.sport, start: date + " 06:05:00 -0600", durationMin: Math.round(s.min * (0.86 + r(s.sport + "d") * 0.25)),
      distance: s.sport === "Run" ? +(s.min / 10.5).toFixed(1) : s.sport === "Bike" ? +(s.min / 3.6).toFixed(1) : +(s.min * 38), distanceUnit: s.sport === "Swim" ? "yd" : "mi", kcal: Math.round(s.min * 9.5), avgHr: Math.round(128 + r("hr") * 18) })) };
}
export function demoFood(date: string): FoodDoc | null {
  if (date > TODAY) return null;
  const r = (s: string) => rnd(date + s);
  const mk = (id: string, time: string, title: string, kcal: number, p: number, c: number, f: number) => ({ id: date + id, time, title, items: [{ name: title, portion: "1 serving", kcal, protein: p, carbs: c, fat: f, fiber: 4 }], totals: { kcal, protein: p, carbs: c, fat: f, fiber: 4 }, confidence: "medium", caveat: "Portion size is the main unknown.", photo: false, scale: 1 });
  const e = [mk("b", "7:10 AM", "Egg bites and berries", 410 + Math.round(r("b") * 80), 34, 22, 21), mk("l", "12:25 PM", "Chicken shawarma bowl", 640 + Math.round(r("l") * 120), 52, 48, 24)];
  if (date !== TODAY) e.push(mk("d", "6:40 PM", "Hibachi steak and vegetables", 720 + Math.round(r("d") * 260), 58, 41, 33), mk("s", "8:15 PM", "Greek yogurt", 180, 24, 12, 4));
  return { date, entries: e };
}
export function demoLog(date: string): DayLog | null {
  if (date >= TODAY) return null;
  const r = rnd(date + "f");
  return { date, feel: SESSIONS.some((s) => s.date === date) ? 2 + Math.round(r * 3) : undefined, note: r > 0.8 ? "Legs heavy early, came around after 10 minutes." : undefined, extras: r > 0.7 && !SESSIONS.some((s) => s.date === date) ? [{ id: "x" + date, kind: "Stretch", name: "Hips and hamstrings", min: 15 }] : [], manual: [] };
}
