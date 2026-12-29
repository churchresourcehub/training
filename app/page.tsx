import { loadDays, loadSettings, configStatus, lastSync, loadMeasures } from "@/lib/data";
import { today, lastNDays, addDays, weekday, weekdayLong, pretty, dayNum, daysUntil, mondayOf, hm } from "@/lib/dates";
import { sumTotals, FEEL, SITES } from "@/lib/types";
import { SESSIONS as PLAN, WEEKS, RACES, PLAN_START, SEASON_END, weekOf, dayPlan, isOptionalDay, sportOf, color, label, report, type Report } from "@/lib/plan";
import { Spark, Line, StackBars, FuelBars } from "./charts";
import { Scene, GoalBars, sunWords } from "./sunrise";
import { me } from "@/lib/people";
import { sunOf } from "@/lib/sun";
import { SportIcon, Check, Bowl } from "./icons";
import { Feel, MarkDone, Optional } from "./today-client";
export const dynamic = "force-dynamic";

const n0 = (v?: number | null, d = 0) => (v == null || !Number.isFinite(v) ? "–" : v.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d }));

export default async function Page() {
  const cfg = configStatus();
  if (!cfg.blob) return <main className="shell"><div className="panel"><h1 className="head">Storage isn't connected yet</h1><p className="mute" style={{ marginTop: 6 }}>Open <a className="link" href="/setup">Setup</a> to see what's missing.</p></div></main>;
  const t = today();
  const dates = lastNDays(56, t);
  const mon = mondayOf(t);
  const week = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const [person, rows, settings, sync, measures] = await Promise.all([me(), loadDays([...dates, ...week.filter((d) => d > t)]), loadSettings(), lastSync(), loadMeasures()]);
  const sun = await sunOf(person, t, "self");
  const mine = settings.followPlan, SESSIONS = mine ? PLAN : []; // someone not on the plan never sees its sessions, or gets marked as missing them
  const by = Object.fromEntries(rows.map((r) => [r.date, r]));
  const T = by[t];
  const m = (date: string, k: string) => by[date]?.day?.metrics?.[k]?.value;
  const series = (k: string) => dates.map((d) => m(d, k) ?? null);
  const latest = (k: string) => { for (let i = dates.length - 1; i >= 0; i--) { const v = m(dates[i], k); if (v != null) return { v, date: dates[i], i }; } return null; };
  const avg = (k: string, n: number) => { const v = dates.slice(-n).map((d) => m(d, k)).filter((x): x is number => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

  // fuel
  const food = sumTotals(T.food?.entries || []);
  const left = settings.kcalTarget - food.kcal;
  const burned = (m(t, "activeKcal") || 0) + (m(t, "basalKcal") || 0);
  const last14 = dates.slice(-14);
  const eaten14 = last14.map((d) => { const e = by[d].food?.entries; return e?.length ? sumTotals(e).kcal : null; });
  const burned14 = last14.map((d) => { const a = m(d, "activeKcal"), b = m(d, "basalKcal"); return a || b ? (a || 0) + (b || 0) : null; });

  // training
  const wk = mine ? weekOf(t) : null;
  const started = !mine || t >= PLAN_START;
  const rep = (d: string): Report[] => SESSIONS.filter((s) => s.date === d).map((s) => report(s, by[d]?.day?.workouts || [], by[d]?.log || null, t));
  const todayRep = rep(t);
  const optional = !mine || isOptionalDay(t) || !started;
  const loose = (T.day?.workouts || []).filter((w) => !todayRep.length || sportOf(w) === "Walk" || !["Swim", "Bike", "Run"].includes(sportOf(w)));
  const nextUp = SESSIONS.find((s) => s.date > t);
  const yRep = rep(addDays(t, -1));
  const weekReps = week.map((d) => ({ d, reps: rep(d), extras: by[d]?.log?.extras || [], other: (by[d]?.day?.workouts || []) }));
  const plannedMin = weekReps.flatMap((x) => x.reps).reduce((a, s) => a + s.min, 0);
  const minsDone = (d: string) => (by[d]?.day?.workouts || []).reduce((a, w) => a + w.durationMin, 0) + (by[d]?.log?.extras || []).reduce((a, x) => a + x.min, 0)
    + rep(d).filter((r) => r.manual).reduce((a, r) => a + r.min, 0);
  const doneMin = week.reduce((a, d) => a + minsDone(d), 0);
  const maxMin = Math.max(30, ...weekReps.flatMap((x) => x.reps.map((r) => r.min)));
  const sleep = latest("sleep");

  const slept = sleep && sleep.date >= addDays(t, -1) ? sleep.v : null;
  const rh = series("restingHr").filter((v): v is number => v != null), rl = latest("restingHr");
  const rhr = rl ? { v: rl.v, lo: Math.min(...rh), hi: Math.max(...rh), pos: Math.max(...rh) > Math.min(...rh) ? (rl.v - Math.min(...rh)) / (Math.max(...rh) - Math.min(...rh)) : 0.5 } : null;

  // 8-week training chart
  const weeks8 = Array.from({ length: 8 }, (_, i) => addDays(mon, (i - 7) * 7));
  const sports = ["Swim", "Bike", "Run", "Strength", "HIIT", "Stretch", "Other"];
  const cols = weeks8.map((s) => { const ds = Array.from({ length: 7 }, (_, i) => addDays(s, i));
    return sports.map((sp) => ({ color: ["Swim", "Bike", "Run"].includes(sp) ? color(sp) : "var(--lift)", v: ds.reduce((a, d) => a + (by[d]?.day?.workouts || []).filter((w) => sportOf(w) === sp).reduce((x, w) => x + w.durationMin, 0) + (by[d]?.log?.extras || []).filter((x) => x.kind === sp).reduce((x, e) => x + e.min, 0), 0) })); });
  const ghost = weeks8.map((s) => SESSIONS.filter((x) => x.date >= s && x.date <= addDays(s, 6)).reduce((a, x) => a + x.min, 0));

  // season line
  const span = (Date.parse(SEASON_END) - Date.parse(PLAN_START)) / 86400000;
  const pos = (d: string) => Math.max(0, Math.min(100, ((Date.parse(d) - Date.parse(PLAN_START)) / 86400000 / span) * 100));
  const phases = [...new Set(WEEKS.map((w) => w.phase))].map((p) => ({ p, n: WEEKS.filter((w) => w.phase === p).length }));

  const trend = (k: string, name: string, sub: string, unit: string, d: number, col: string, v: number | null | undefined, vals: (number | null)[], delta?: string) => (
    <div className="trend" key={k}><div className="k">{name}<small>{delta || sub}</small></div><Spark values={vals} color={col} /><div className="v bib">{n0(v, d)}<small>{unit}</small></div></div>);
  const w = latest("weight"); const wPrev = w ? (() => { for (let i = w.i - 7; i >= 0; i--) { const v = m(dates[i], "weight"); if (v != null) return v; } return null; })() : null;
  const wDelta = w && wPrev != null ? `${w.v - wPrev <= 0 ? "down" : "up"} ${Math.abs(w.v - wPrev).toFixed(1)} lb in a week` : undefined;

  const Slab = ({ r }: { r: Report }) => (<div className="slab">
    <div className="block" style={{ background: color(r.sport) }}><SportIcon sport={r.sport} /><div><div className="bib">{r.status === "done" ? Math.round(r.actualMin!) : r.min}</div><small>{r.status === "done" ? `of ${r.min} min` : "min"}</small></div></div>
    <div className="what"><h3>{label(r.sport)}{r.status === "done" ? <span className="done-tag"><Check /> {r.verdict}</span> : r.status === "missed" ? <span className="opt-tag">Not recorded</span> : null}</h3>
      {r.status === "done" && !r.manual ? <p style={{ color: "var(--foam)" }}>{[r.distance ? `${n0(r.distance, r.distanceUnit === "yd" || r.distanceUnit === "m" ? 0 : 1)} ${r.distanceUnit || ""}` : null, r.avgHr ? `${r.avgHr} bpm avg` : null, r.kcal ? `${n0(r.kcal)} kcal` : null].filter(Boolean).join("  ·  ")}</p> : null}
      <p>{r.text}</p>
      {r.status !== "done" || r.manual ? <div className="row-btns"><MarkDone date={r.date} sport={r.sport} done={!!r.manual} /></div> : null}
    </div></div>);

  return (<main className="shell">
    <div className="dayhead">
      <div><h1>{weekdayLong(t)}</h1><div className="when">{pretty(t)}{sync ? "" : " · health data not synced yet"}</div></div>
      {!mine ? <a className="btn sm" href="/enter">Add by hand</a> : <div className="phase">{wk && started ? <><strong>Week {wk.week} of {WEEKS.length}</strong>{wk.phase}, {wk.kind.toLowerCase()} week</> : <><strong>Plan starts {pretty(PLAN_START)}</strong>{daysUntil(PLAN_START)} day{daysUntil(PLAN_START) === 1 ? "" : "s"} out</>}</div>}
    </div>

    {settings.unset ? <section className="panel nudge"><div><h2 className="head">Pick your own targets</h2><p className="small mute" style={{ marginTop: 4 }}>The calorie and protein numbers below are placeholders until you do.</p></div><a className="btn go sm" href="/settings">Set targets</a></section> : null}
    <div className="cols">
      <div>
        <section className="panel day"><Scene frac={sun.frac} full={sun.full} label={`Today: ${sunWords(sun)}`} /><div className="in">
          <div className="ch-head"><h2 className="head">{sunWords(sun)}</h2><a className="link small" href="/you#goals">Change goals</a></div><GoalBars goals={sun.goals} /></div></section>
        <section className="panel">
          <Line name="Calories" href="/log" frac={food.kcal / settings.kcalTarget} color={left < 0 ? "var(--run)" : "var(--bike)"} big={n0(food.kcal)} unit={`of ${n0(settings.kcalTarget)}`} note={left < 0 ? `${n0(-left)} over your target` : `${n0(left)} left today`} />
          <Line name="Protein" href="/log" frac={food.protein / settings.proteinTarget} color="var(--fuel)" big={n0(food.protein)} unit={`of ${n0(settings.proteinTarget)} g`} note={food.protein >= settings.proteinTarget ? "Target reached" : `${n0(settings.proteinTarget - food.protein)} g to go`} />
          <Line name="Sleep" href={`/day/${t}`} frac={slept == null ? null : slept / 8} color="var(--rest)" big={slept == null ? "–" : slept.toFixed(1)} unit="hours" note={avg("sleep", 7) != null ? `${n0(avg("sleep", 7), 1)} a night over the last week` : "Comes from a watch, or type it in"} />
          <Line name="Training this week" href="/workouts" frac={doneMin / Math.max(plannedMin || 150, 1)} color="var(--run)" big={hm(doneMin)} unit={plannedMin ? `of ${hm(plannedMin)}` : "hours"} note={plannedMin ? "Done against the plan" : "2:30 is a good week"} />
          <Line name="Resting heart rate" href="/history" at={rhr ? rhr.pos : null} color="var(--swim)" big={rhr ? n0(rhr.v) : "–"} unit="bpm" note={rhr ? `Between ${n0(rhr.lo)} and ${n0(rhr.hi)} over 8 weeks` : "Comes from a watch"} />
        </section>

        <section className="panel">
          <h2 className="head t-move">{!mine ? "Move today" : !started ? "Before the plan starts" : optional && !todayRep.length ? "Today is optional" : "Today's training"}</h2>
          {!started ? <p className="mute" style={{ marginTop: 6 }}>The plan starts {weekdayLong(PLAN_START)}, {pretty(PLAN_START)}. Until then nothing is scheduled, and anything you record still shows up here.</p> : null}
          <div style={{ marginTop: 14 }}>
            {todayRep.map((r, i) => <Slab key={i} r={r} />)}
            {optional ? <div style={{ marginTop: todayRep.length ? 14 : 0 }}><Optional date={t} extras={T.log?.extras || []} sunday={mine && started && weekday(t) === "Sun"} /></div> : null}
            {!todayRep.length && !optional ? <p className="mute">{dayPlan(t)[0]?.text || "Rest day."}</p> : null}
            {loose.length ? <p className="small" style={{ marginTop: 14 }}>Recorded today: {loose.map((w) => `${w.name}, ${w.durationMin} min`).join("; ")}. <a className="link" href={`/day/${t}`}>See the day</a></p> : null}
            {todayRep.some((r) => r.status === "done") || (T.log?.extras || []).length ? <Feel date={t} feel={T.log?.feel} note={T.log?.note} /> : null}
            {nextUp && (!todayRep.length || todayRep.every((r) => r.status === "done")) ? <p className="small mute" style={{ marginTop: 14 }}>Next up: {label(nextUp.sport)}, {nextUp.min} min on {weekdayLong(nextUp.date)}{daysUntil(nextUp.date) > 6 ? `, ${pretty(nextUp.date)}` : ""}.</p> : null}
          </div>
        </section>

        {yRep.length ? <section className="panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}><h2 className="head t-chart">How yesterday went</h2><a className="link small" href={`/day/${addDays(t, -1)}`}>Review the day</a></div>
          <div style={{ marginTop: 14 }}>{yRep.map((r, i) => <Slab key={i} r={r} />)}
            {by[addDays(t, -1)]?.log?.feel ? <p className="small" style={{ marginTop: 12 }}>You said it felt <strong>{FEEL[by[addDays(t, -1)].log!.feel!].toLowerCase()}</strong>.{by[addDays(t, -1)].log!.note ? ` "${by[addDays(t, -1)].log!.note}"` : ""}</p>
              : yRep.some((r) => r.status === "done") ? <Feel date={addDays(t, -1)} feel={undefined} note={by[addDays(t, -1)]?.log?.note} /> : null}
          </div>
        </section> : null}

        <section className="panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
            <h2 className="head t-chart">This week</h2><span className="small mute">{mine ? `${hm(doneMin)} done of ${hm(plannedMin)} planned` : `${hm(doneMin)} of movement`}</span></div>
          <div className="week">{weekReps.map(({ d, reps, extras, other }) => (
            <a key={d} href={d <= t ? `/day/${d}` : "/workouts"} className={"wd" + (d === t ? " today" : "")} aria-label={`${weekdayLong(d)}: ${reps.map((r) => `${label(r.sport)} ${r.min} min ${r.status}`).join(", ") || "optional or rest"}`}>
              <span className="l">{weekday(d)}</span><span className="bib n">{dayNum(d)}</span>
              <span className="marks">
                {reps.map((r, i) => <span key={i} className={"mark" + (r.status === "done" ? " done" : "")} style={{ height: Math.max(9, (r.min / maxMin) * 58), borderColor: r.status === "done" ? "transparent" : color(r.sport), background: r.status === "done" ? color(r.sport) : "transparent", opacity: r.status === "missed" ? 0.35 : 1 }} />)}
                {!mine ? other.filter((w) => w.durationMin >= 5).slice(0, 4).map((w) => <span key={w.id} className="mark done" style={{ height: Math.max(9, Math.min(1, w.durationMin / 60) * 44), background: color(sportOf(w)) }} />) : null}
                {extras.map((x) => <span key={x.id} className="mark done" style={{ height: 9, background: color(x.kind) }} />)}
                {!reps.length && !extras.length && (mine || !other.length) ? <span className="restdot" /> : null}
              </span>
            </a>))}</div>
          <div className="legend"><span><i style={{ background: "var(--swim)" }} />Swim</span><span><i style={{ background: "var(--bike)" }} />Ride</span><span><i style={{ background: "var(--run)" }} />Run</span>{mine ? <span><i style={{ border: "2px solid var(--mute)" }} />Still to do</span> : <span><i style={{ background: "var(--lift)" }} />Other</span>}</div>
          {wk?.note && started ? <p className="small mute" style={{ marginTop: 10 }}>{wk.note}</p> : null}
        </section>

        <section className="panel">
          <h2 className="head t-food">Fuel, last 14 days</h2>
          <FuelBars eaten={eaten14} burned={burned14} target={settings.kcalTarget} labels={[pretty(last14[0]), "Today"]} />
          <div className="legend"><span><i style={{ background: "var(--fuel)" }} />Eaten</span><span><i style={{ background: "var(--foam)", height: 3, borderRadius: 2 }} />Burned</span><span><i style={{ borderTop: "2px dashed var(--mute)", height: 0, borderRadius: 0 }} />Target</span></div>
        </section>
      </div>

      <div>
        {mine ? <section className="panel">
          <h2 className="head t-flag">Season</h2>
          <div className="season-wrap">
            <div className="season">{phases.map((p, i) => <span key={p.p} className="ph" style={{ flex: p.n, background: i % 2 ? "var(--raised)" : "light-dark(#cfd6ea,#3a4170)" }}>{p.n >= 5 ? p.p : ""}</span>)}</div>
            {RACES.map((r) => <span key={r.name} className="flag" style={{ left: `calc(${pos(r.date)}% - 2px)`, background: r.color }} />)}
            {started ? <span className="now" style={{ left: `${pos(t)}%` }} aria-label="Today" /> : null}
          </div>
          <div className="races">{RACES.map((r) => <div className="race" key={r.name}><i style={{ background: r.color }} /><div><strong>{r.name}</strong><div className="small mute">{r.kind} · {pretty(r.date)}</div></div><div className="bib d">{daysUntil(r.date)}<small>days</small></div></div>)}</div>
        </section> : null}

        <section className="panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}><h2 className="head t-body">Body</h2><a className="link small" href="/history">All history</a></div>
          <div style={{ marginTop: 6 }}>
            {trend("w", "Weight", w ? `last weighed ${pretty(w.date)}` : sync ? "no weigh-in in the last 8 weeks" : "from a scale, or typed in", "lb", 1, "var(--foam)", w?.v, series("weight"), wDelta)}
            {trend("r", "Resting heart rate", "8 weeks", "bpm", 0, "var(--run)", latest("restingHr")?.v, series("restingHr"))}
            {trend("h", "HRV", "8 weeks", "ms", 0, "var(--rest)", latest("hrv")?.v, series("hrv"))}
            {trend("s", "Sleep", "7-night average", "h", 1, "var(--rest)", avg("sleep", 7), series("sleep").slice(-28))}
            {trend("st", "Steps", "7-day average", "", 0, "var(--bike)", avg("steps", 7), series("steps").slice(-28))}
          </div>
          {!sync ? <p className="small mute" style={{ marginTop: 8 }}>These fill in after your first sync, or as you <a className="link" href="/enter">add them by hand</a>. <a className="link" href="/setup">Set up sync</a></p> : null}
        </section>

        <section className="panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}><h2 className="head t-body">Measurements</h2><a className="link small" href="/measure">{measures.length ? "Record or edit" : "Add yours"}</a></div>
          {measures.length ? <div style={{ marginTop: 6 }}>{SITES.map(([k, name]) => { const have = measures.filter((e) => e.v[k] != null); if (!have.length) return null; const first = have[0], last = have[have.length - 1], d = last.v[k] - first.v[k];
            return <div className="num" key={k}><div className="k">{name}<small>{have.length > 1 ? `${Math.abs(d) < 0.05 ? "Unchanged" : `${d < 0 ? "Down" : "Up"} ${+Math.abs(d).toFixed(2)} in`} since ${pretty(first.date)}, ${first.date.slice(0, 4)}` : "One reading so far"}, last measured {pretty(last.date)}, {last.date.slice(0, 4)}</small></div>
              <div className="bib v">{+last.v[k].toFixed(2)}<small>in</small></div></div>; })}</div>
            : <p className="mute" style={{ marginTop: 8 }}>Waist, hips, chest, bicep, thigh and neck. No app syncs these, so you enter them here.</p>}
        </section>

        <section className="panel">
          <h2 className="head t-chart">Training by week</h2>
          <StackBars cols={cols} ghost={ghost} labels={[`Week of ${pretty(weeks8[0])}`, "This week"]} />
          <div className="legend"><span><i style={{ background: "var(--swim)" }} />Swim</span><span><i style={{ background: "var(--bike)" }} />Ride</span><span><i style={{ background: "var(--run)" }} />Run</span><span><i style={{ background: "var(--lift)" }} />{mine ? "Optional" : "Other"}</span>{mine ? <span><i style={{ border: "2px dashed var(--line)" }} />Planned</span> : null}</div>
        </section>

        <section className="panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><h2 className="head t-food">Eaten today</h2><a className="link small" href="/log">Open food log</a></div>
          <div style={{ marginTop: 6 }}>
            {(T.food?.entries || []).length === 0 ? <p className="mute" style={{ marginTop: 8 }}>Nothing logged yet. Take a photo of your next meal.</p> :
              T.food!.entries.map((e) => <div className="meal" key={e.id}>{e.photo ? <img src={`/api/photo/${e.id}`} alt="" /> : <span className="ph"><Bowl /></span>}
                <div><div className="t">{e.title}</div><div className="small mute">{e.time} · {n0(e.totals.protein * (e.scale ?? 1))} g protein</div></div>
                <div className="bib k">{n0(e.totals.kcal * (e.scale ?? 1))}<small>kcal</small></div></div>)}
          </div>
          {burned ? <p className="small mute" style={{ marginTop: 10 }}>Burned so far today: {n0(burned)} kcal, counting resting burn.</p> : null}
        </section>
      </div>
    </div>
    {!cfg.anthropic ? <p className="small mute" style={{ marginTop: 14 }}>Food photos need an Anthropic key. <a className="link" href="/setup">Setup</a></p> : null}
  </main>);
}
