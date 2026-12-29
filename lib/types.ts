export type Metric = { value: number; unit?: string; extra?: Record<string, number> };
export type Workout = { id: string; name: string; start: string; durationMin: number; distance?: number; distanceUnit?: string; kcal?: number; avgHr?: number; maxHr?: number; elevFt?: number; indoor?: boolean;
  // mile splits when the watch recorded them: [seconds, miles covered (1 for a full mile), average heart rate or 0]
  splits?: [number, number, number][];
  // From a Garmin export: the sport Garmin filed it under, its training load and aerobic effect, and where it was.
  kind?: string; load?: number; te?: number; place?: string; src?: string; steps?: number };
export type DayDoc = { date: string; metrics: Record<string, Metric>; workouts: Workout[]; updatedAt?: string };
// Health data is stored one file per year, so ten years of history is ten reads instead of thousands.
export type YearDoc = { year: string; days: Record<string, DayDoc> };
export type Totals = { kcal: number; protein: number; carbs: number; fat: number; fiber: number };
export type FoodItem = { name: string; portion: string } & Totals;
export type FoodEntry = { id: string; time: string; title: string; note?: string; items: FoodItem[]; totals: Totals; confidence?: string; caveat?: string; photo?: boolean; scale?: number };
export type FoodDoc = { date: string; entries: FoodEntry[] };
export type Extra = { id: string; kind: string; name: string; min: number };
// What you tell the hub about a day: how it felt, a note, optional routines done, sessions marked done by hand.
export type DayLog = { date: string; feel?: number; note?: string; extras: Extra[]; manual: string[] };
// The written explanation of one day, kept so it isn't paid for twice.
export type DayRead = { date: string; at: string; headline: string; body: string[]; next?: string };
// followPlan: whether the triathlon plan is this person's own, so its sessions and races show up on their Today page.
export type Settings = { kcalTarget: number; proteinTarget: number; weightGoal?: number; followPlan: boolean; unset?: boolean };
export const DEFAULT_SETTINGS: Settings = { kcalTarget: 2200, proteinTarget: 180, followPlan: true };
// Someone new starts from a neutral place, and "unset" keeps asking until they pick their own targets.
export const NEW_SETTINGS: Settings = { kcalTarget: 2000, proteinTarget: 100, followPlan: false, unset: true };
export const ZERO: Totals = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
export const FEEL = ["", "Rough", "Hard", "Okay", "Good", "Great"];
export function sumTotals(es: FoodEntry[]): Totals {
  return es.reduce((a, e) => { const s = e.scale ?? 1; return { kcal: a.kcal + e.totals.kcal * s, protein: a.protein + e.totals.protein * s, carbs: a.carbs + e.totals.carbs * s, fat: a.fat + e.totals.fat * s, fiber: a.fiber + (e.totals.fiber || 0) * s }; }, { ...ZERO });
}

// Tape-measure readings, entered by hand. Nothing syncs these: Apple Health has no slot for most of them.
export const SITES: [string, string][] = [["waist", "Waist"], ["hips", "Hips"], ["chest", "Chest"], ["bicep", "Bicep"], ["thigh", "Thigh"], ["neck", "Neck"]];
export type Measure = { date: string; v: Record<string, number> };
export type MeasureDoc = { entries: Measure[] };
// Routines and hand-marked sessions per day, kept in one file for Challenges.
export type MovesDoc = { days: Record<string, { n: number; min: number }> };
