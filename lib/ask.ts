import type { DayDoc, Workout } from "./types";
import { sportOf } from "./plan";
import { despike, SPIKE } from "./clean";
import { mondayOf } from "./dates";

// Everything a question about the record could need, worked out here so the model reads answers off tables instead of doing arithmetic over a thousand rows.
type W = Workout & { date: string; sport: string };
const r1 = (v: number) => Math.round(v * 10) / 10;
const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")}`;
const top = <T,>(a: T[], by: (x: T) => number, n: number) => [...a].sort((x, y) => by(y) - by(x)).slice(0, n);

export function buildPack(days: DayDoc[], today: string): string {
  const ws: W[] = days.flatMap((d) => d.workouts.filter((w) => w.durationMin >= 1).map((w) => ({ ...w, date: d.date, sport: sportOf(w) })));
  const train = ws.filter((w) => w.sport !== "Walk");
  const L: string[] = [];
  L.push(`TODAY ${today}. RECORD ${days[0]?.date} to ${days[days.length - 1]?.date}. ${ws.length} workouts (${train.length} not counting walks and hikes).`);
  L.push("UNITS: run, ride and walk distance in miles; swim distance in yards; time in minutes; weight and lean mass in lb.");
  const withSplits = ws.filter((w) => w.splits?.length);
  L.push(`MILE SPLITS: ${withSplits.length} workouts carry mile splits (the ones an Apple Watch recorded). They appear in the workout list as "splits" and in the fastest-mile table. Workouts without them have only their summary.`);
  L.push("WHAT IS NOT STORED: swim laps, intervals inside a mile, GPS routes, power and cadence.");
  const loaded = train.filter((w) => w.load);
  L.push(loaded.length ? `WORKLOAD: ${loaded.length} workouts carry Garmin's training load (a score for how hard the session was on the body), from ${loaded[0].date} on. For "hardest" or "biggest workload" use the load tables first, and say that older workouts have no load score. Training minutes and workout calories cover the whole record.`
    : "WORKLOAD: there is no training-load score. The nearest measures are training minutes in a day and calories burned in workouts.");

  const sum = <K extends string>(key: (w: W) => K) => { const m = new Map<K, { n: number; min: number; swim: number; ride: number; run: number; kcal: number; what: string[] }>();
    for (const w of train) { const k = key(w); const r = m.get(k) || { n: 0, min: 0, swim: 0, ride: 0, run: 0, kcal: 0, what: [] }; r.n++; r.min += w.durationMin; r.kcal += w.kcal || 0;
      if (w.sport === "Swim") r.swim += w.distance || 0; if (w.sport === "Bike") r.ride += w.distance || 0; if (w.sport === "Run") r.run += w.distance || 0;
      r.what.push(`${w.name} ${w.durationMin}m`); m.set(k, r); } return [...m.entries()]; };
  L.push("", "BY YEAR (walks left out): year, workouts, hours, swim yd, ride mi, run mi", ...sum((w) => w.date.slice(0, 4)).sort().map(([k, r]) => `${k}, ${r.n}, ${r1(r.min / 60)}, ${Math.round(r.swim)}, ${r1(r.ride)}, ${r1(r.run)}`));
  L.push("", "BIGGEST 15 DAYS BY TRAINING MINUTES (walks left out): date, minutes, workout kcal, what was done", ...top(sum((w) => w.date), (x) => x[1].min, 15).map(([k, r]) => `${k}, ${r.min}, ${r.kcal}, ${r.what.join(" + ")}`));
  if (loaded.length) {
    const byDay = new Map<string, { load: number; what: string[] }>(); for (const w of loaded) { const r = byDay.get(w.date) || { load: 0, what: [] }; r.load += w.load!; r.what.push(`${w.name} ${w.durationMin}m (load ${w.load})`); byDay.set(w.date, r); }
    L.push("", "HARDEST 15 DAYS BY GARMIN TRAINING LOAD: date, total load, what was done", ...top([...byDay.entries()], (x) => x[1].load, 15).map(([k, r]) => `${k}, ${r.load}, ${r.what.join(" + ")}`));
    L.push("", "HARDEST 10 SINGLE WORKOUTS BY GARMIN TRAINING LOAD: date, name, load, minutes, avg HR, aerobic effect of 5", ...top(loaded, (w) => w.load!, 10).map((w) => `${w.date}, ${w.name}, ${w.load}, ${w.durationMin}, ${w.avgHr ?? ""}, ${w.te ?? ""}`));
  }
  L.push("", "BIGGEST 10 DAYS BY WORKOUT CALORIES: date, kcal, minutes", ...top(sum((w) => w.date), (x) => x[1].kcal, 10).map(([k, r]) => `${k}, ${r.kcal}, ${r.min}`));
  L.push("", "BIGGEST 10 WEEKS (week starting Monday): start, hours, workouts", ...top(sum((w) => mondayOf(w.date)), (x) => x[1].min, 10).map(([k, r]) => `${k}, ${r1(r.min / 60)}, ${r.n}`));
  L.push("", "BIGGEST 10 MONTHS: month, hours, workouts", ...top(sum((w) => w.date.slice(0, 7)), (x) => x[1].min, 10).map(([k, r]) => `${k}, ${r1(r.min / 60)}, ${r.n}`));

  const row = (w: W, extra = "") => `${w.date}, ${w.name}, ${w.distance ?? ""} ${w.distance ? w.distanceUnit : ""}, ${w.durationMin} min${w.avgHr ? `, avg HR ${w.avgHr}` : ""}${extra}`;
  const of = (s: string) => train.filter((w) => w.sport === s && w.distance);
  for (const [s, label] of [["Run", "RUNS"], ["Bike", "RIDES"], ["Swim", "SWIMS"]] as const) L.push("", `LONGEST 10 ${label} BY DISTANCE`, ...top(of(s), (w) => w.distance!, 10).map((w) => row(w)));
  L.push("", "LONGEST 10 WORKOUTS BY TIME, ANY KIND", ...top(train, (w) => w.durationMin, 10).map((w) => row(w)));
  // Pace from a summary is distance over elapsed time. Anything outside a believable range is a GPS or recording fault and is left out.
  const pace = (w: W) => (w.durationMin * 60) / w.distance!;
  const runs = of("Run").filter((w) => pace(w) >= 300 && pace(w) <= 1200);
  for (const [min, label] of [[1, "1 MILE OR MORE"], [3.1, "5K OR MORE"], [6.2, "10K OR MORE"], [13.1, "HALF MARATHON OR MORE"]] as const) { const pool = runs.filter((w) => w.distance! >= min);
    if (pool.length) L.push("", `FASTEST RUNS OF ${label} BY AVERAGE PACE (${pool.length} such runs)`, ...top(pool, (w) => -pace(w), 8).map((w) => row(w, `, ${mmss(pace(w))} per mile`))); }
  const miles = train.filter((w) => w.sport === "Run").flatMap((w) => (w.splits || []).map(([sec, mi, hr], k) => ({ w, k, sec, mi, hr }))).filter((x) => x.mi >= 0.97 && x.sec >= 270 && x.sec <= 1500);
  if (miles.length) L.push("", `FASTEST 12 SINGLE MILES INSIDE A RUN (from ${miles.length} recorded mile splits): date, which mile, time, avg HR, the run it was in`, ...top(miles, (x) => -x.sec, 12).map((x) => `${x.w.date}, mile ${x.k + 1}, ${mmss(x.sec)}, ${x.hr || ""}, ${x.w.name} ${x.w.distance} mi in ${x.w.durationMin} min`));
  const rides = of("Bike").filter((w) => w.distance! >= 10 && w.distance! / (w.durationMin / 60) <= 30);
  if (rides.length) L.push("", `FASTEST RIDES OF 10 MILES OR MORE BY AVERAGE SPEED (${rides.length} such rides)`, ...top(rides, (w) => w.distance! / w.durationMin, 8).map((w) => row(w, `, ${r1(w.distance! / (w.durationMin / 60))} mph`)));
  const swims = of("Swim").filter((w) => w.distance! >= 400 && pace(w) * 100 >= 60 && pace(w) * 100 <= 300);
  if (swims.length) L.push("", `FASTEST SWIMS OF 400 YD OR MORE BY AVERAGE PACE (${swims.length} such swims)`, ...top(swims, (w) => -pace(w), 8).map((w) => row(w, `, ${mmss(pace(w) * 100)} per 100 yd`)));
  L.push("", "HIGHEST 8 AVERAGE HEART RATES IN A WORKOUT OF 20 MIN OR MORE", ...top(train.filter((w) => w.avgHr && w.durationMin >= 20), (w) => w.avgHr!, 8).map((w) => row(w)));

  // body and recovery
  const i0 = Date.parse((days[0]?.date || today) + "T12:00:00Z");
  const series = (k: string, min = 0) => { let p = days.map((d) => [Math.round((Date.parse(d.date + "T12:00:00Z") - i0) / 86400000), d.metrics[k]?.value] as [number, number]).filter((x) => x[1] != null && x[1] > min);
    if (SPIKE[k]) p = despike(p, SPIKE[k]); return p.map(([i, v]) => ({ date: new Date(i0 + i * 86400000).toISOString().slice(0, 10), v })); };
  const M: [string, string, number, number][] = [["x:garmin_load_acute", "Garmin 7-day load", 0, 0], ["x:garmin_training_readiness", "Training readiness", 0, 0], ["x:garmin_body_battery_high", "Body Battery high", 0, 0], ["x:garmin_stress_avg", "Stress avg", 0, 0], ["totalKcal", "Kcal burned per day", 0, 0], ["weight", "Weight lb", 1, 0], ["bodyFat", "Body fat %", 1, 0], ["leanMass", "Lean mass lb", 1, 0], ["restingHr", "Resting HR", 0, 0], ["hrv", "HRV ms", 0, 0], ["sleep", "Sleep h", 1, 2], ["vo2max", "VO2 max", 1, 0], ["steps", "Steps", 0, 0]];
  const S = Object.fromEntries(M.map(([k, , , min]) => [k, series(k, min)]));
  L.push("", "BODY AND RECOVERY, ALL-TIME (stray scale readings and nights under 2 h left out): measure, readings, first, latest, lowest, highest");
  for (const [k, label, d] of M) { const p = S[k]; if (!p.length) continue; const lo = p.reduce((a, x) => (x.v < a.v ? x : a)), hi = p.reduce((a, x) => (x.v > a.v ? x : a)), f = p[0], l = p[p.length - 1];
    L.push(`${label}, ${p.length}, ${f.v.toFixed(d)} on ${f.date}, ${l.v.toFixed(d)} on ${l.date}, ${lo.v.toFixed(d)} on ${lo.date}, ${hi.v.toFixed(d)} on ${hi.date}`); }
  const months = [...new Set(M.flatMap(([k]) => S[k].map((x) => x.date.slice(0, 7))))].sort();
  L.push("", `MONTHLY AVERAGES (blank = nothing recorded): month, ${M.map((m) => m[1]).join(", ")}`,
    ...months.map((mo) => `${mo}, ${M.map(([k, , d]) => { const v = S[k].filter((x) => x.date.startsWith(mo)).map((x) => x.v); return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(d) : ""; }).join(", ")}`));
  if (S.totalKcal.length) L.push("", "MOST CALORIES BURNED IN A WHOLE DAY (movement plus resting), TOP 8", ...top(S.totalKcal, (x) => x.v, 8).map((x) => `${x.date}, ${Math.round(x.v)}`));
  L.push("", "MOST STEPS, TOP 5 DAYS", ...top(S.steps, (x) => x.v, 5).map((x) => `${x.date}, ${Math.round(x.v)}`));

  L.push("", "EVERY WORKOUT, NEWEST FIRST: date, start, kind, name, min, distance, avg HR, max HR, kcal, ft climbed, Garmin load, mile splits if recorded",
    ...[...ws].reverse().map((w) => `${w.date}, ${w.start.slice(11, 16)}, ${w.sport}, ${w.name}, ${w.durationMin}, ${w.distance ? `${w.distance} ${w.distanceUnit}` : ""}, ${w.avgHr ?? ""}, ${w.maxHr ?? ""}, ${w.kcal ?? ""}, ${w.elevFt ?? ""}, ${w.load ?? ""}${w.splits?.length && (w.sport === "Run" || w.sport === "Bike") ? `, splits ${w.splits.map(([sec, mi]) => (mi >= 0.97 ? mmss(sec) : `${mmss(sec)} for ${mi} mi`)).join(" / ")}` : ""}`));
  return L.join("\n");
}
