// What a person can share, category by category. No server imports, so forms can use it too.
export const CATS = [
  ["steps", "Steps and movement", "Steps, distance walked, flights, active calories"],
  ["workouts", "Workouts", "What you did, how long and how far"],
  ["sleep", "Sleep", "Hours slept and sleep score"],
  ["heart", "Heart and recovery", "Heart rate, HRV, VO2 max, stress"],
  ["food", "Food", "Meals, photos, calories and protein"],
  ["body", "Weight and body fat", "Scale readings"],
  ["measure", "Measurements", "Waist, hips, chest and the rest"],
  ["notes", "How the day felt", "Your rating and any note you wrote"],
  ["recipes", "Recipes I add", "People in your kitchen always see these"],
] as const;
export type Cat = (typeof CATS)[number][0];
export type Share = Record<Cat, boolean>;
export const catName = (c: Cat) => CATS.find(([k]) => k === c)![1];
const all = (v: boolean) => Object.fromEntries(CATS.map(([k]) => [k, v])) as Share;
export const NOTHING = all(false), EVERYTHING = all(true);

// Someone who joined before these switches existed keeps exactly what they shared then, until they save the new ones.
export function shareOf(p: { share?: Partial<Share>; sharedAt?: string }): Share {
  const s = { ...NOTHING }; for (const [k] of CATS) s[k] = p.share?.[k] === true;
  if (!p.sharedAt) s.recipes = true;
  return s;
}
export function readShare(v: any): Share { const s = { ...NOTHING }; for (const [k] of CATS) s[k] = v?.[k] === true || v?.[k] === "on"; return s; }

// The only numbers a friend can ever be shown, and the switch each one answers to. Anything not listed here stays private, whatever the switches say.
export const METRIC_CAT: Record<string, Cat> = {
  steps: "steps", walkRunDist: "steps", flights: "steps", activeKcal: "steps",
  exerciseMin: "workouts", cycleDist: "workouts", swimDist: "workouts", "x:garmin_intensity_min": "workouts", "x:garmin_load_acute": "workouts", "x:garmin_load_chronic": "workouts",
  sleep: "sleep", "x:garmin_sleep_score": "sleep",
  restingHr: "heart", hrv: "heart", vo2max: "heart", hr: "heart", walkHr: "heart", respRate: "heart", hrRecovery: "heart", "x:garmin_training_readiness": "heart", "x:garmin_body_battery_high": "heart", "x:garmin_body_battery_low": "heart", "x:garmin_stress_avg": "heart",
  weight: "body", bodyFat: "body", leanMass: "body", bmi: "body", waist: "measure",
};

// Three daily goals, each one something you can also type in by hand. A goal of 0 is switched off.
export type Goals = { steps: number; min: number; meals: number };
export const GOALS: Goals = { steps: 8000, min: 30, meals: 2 };
export type GoalKey = keyof Goals;
export const GOAL: Record<GoalKey, { cat: Cat; name: string; color: string }> = {
  steps: { cat: "steps", name: "Steps", color: "var(--swim)" }, min: { cat: "workouts", name: "Active minutes", color: "var(--run)" }, meals: { cat: "food", name: "Meals logged", color: "var(--fuel)" },
};
export function goalsOf(p: { goals?: Partial<Goals> }): Goals { return { ...GOALS, ...(p.goals || {}) }; }
export function readGoals(v: any): Goals | null {
  const n = (x: any, hi: number) => { const k = Math.round(Number(x)); return Number.isFinite(k) && k >= 0 && k <= hi ? k : 0; };
  const g = { steps: n(v?.steps, 100000), min: n(v?.min, 600), meals: n(v?.meals, 10) };
  return g.steps || g.min || g.meals ? g : null;
}
