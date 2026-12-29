import { notFound } from "next/navigation";
import { dayView, type Stat } from "@/lib/dayview";
import { loadRead, configStatus } from "@/lib/data";
import { today, addDays, weekdayLong, pretty, hm } from "@/lib/dates";
import { color, label, sportOf } from "@/lib/plan";
import { sumTotals } from "@/lib/types";
import { SportIcon, Check, Bowl } from "../../icons";
import { Feel } from "../../today-client";
import Read from "./read";
import { AiAsk } from "../../ai-ask";
import { me } from "@/lib/people";
import { RemoveWorkout } from "../../enter/form";
export const dynamic = "force-dynamic";

const clock = (s: string) => { const h = +s.slice(11, 13), m = s.slice(14, 16); return Number.isFinite(h) && m ? `${((h + 11) % 12) + 1}:${m} ${h < 12 ? "AM" : "PM"}` : ""; };
const f = (v: number, d = 0) => v.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
function pace(min: number, dist: number, sport: string) {
  if (!dist || !min) return null;
  if (!["Bike", "Swim", "Run", "Walk"].includes(sport)) return null;
  if (sport === "Bike") return `${f(dist / (min / 60), 1)} mph`;
  if (sport === "Swim") { const s = (min * 60) / (dist / 100); return `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")} per 100 yd`; }
  const s = (min * 60) / dist; return `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")} per mile`;
}
function versus(s: Stat) {
  if (s.avg30 != null) { const d = s.value - s.avg30; const near = Math.abs(d) < Math.max(Math.pow(10, -s.digits) / 2, Math.abs(s.avg30) * 0.02);
    return near ? `In line with your 30-day average of ${f(s.avg30, s.digits)}` : `${f(Math.abs(d), s.digits)} ${d > 0 ? "above" : "below"} your 30-day average of ${f(s.avg30, s.digits)}`; }
  if (s.prev) { const d = s.value - s.prev.value; return `${Math.abs(d) < Math.pow(10, -s.digits) / 2 ? "Same as" : `${d > 0 ? "Up" : "Down"} ${f(Math.abs(d), s.digits)} from`} ${pretty(s.prev.date)}`; }
  return "";
}

export default async function Day({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params; const t = today();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date + "T12:00:00Z")) || date > t) notFound();
  const cfg = configStatus();
  const [p, v, read] = await Promise.all([me(), dayView(date), loadRead(date)]);
  const food = v.bundle.food?.entries || [], totals = sumTotals(food), log = v.bundle.log;
  const shown = v.workouts.filter((w) => w.durationMin >= 1); // watch transitions and mis-taps record as zero-minute workouts
  const burn = v.stats.find((s) => s.key === "totalKcal"), active = v.stats.find((s) => s.key === "activeKcal"), wkKcal = shown.reduce((a, w) => a + (w.kcal || 0), 0);
  const planned = v.reports.filter((r) => r.status !== "done" || r.manual);
  const hasData = v.stats.length > 0 || v.workouts.length > 0 || food.length > 0;
  const body = v.stats.filter((s) => ["weight", "bodyFat", "leanMass", "bmi", "waist"].includes(s.key));
  const rest = v.stats.filter((s) => (["sleep", "restingHr", "hrv", "vo2max", "hr", "walkHr", "respRate", "hrRecovery"].includes(s.key) || (s.key.startsWith("x:garmin_") && s.key !== "x:garmin_intensity_min")));
  const move = v.stats.filter((s) => !body.includes(s) && !rest.includes(s));
  const Rows = ({ title, items, icon }: { title: string; items: Stat[]; icon: string }) => items.length ? (<section className="panel"><h2 className={`head t-${icon}`}>{title}</h2>
    <div style={{ marginTop: 4 }}>{items.map((s) => <div className="num" key={s.key}><div className="k">{s.label}{versus(s) ? <small>{versus(s)}</small> : null}
        {s.key === "sleep" && s.extra && s.extra.deep + s.extra.rem + s.extra.core > 0 ? <><span className="split" style={{ marginTop: 8 }} aria-hidden="true"><i style={{ width: `${(s.extra.deep / s.value) * 100}%`, background: "color-mix(in srgb, var(--rest) 62%, #1a0f4d)" }} /><i style={{ width: `${(s.extra.core / s.value) * 100}%`, background: "var(--rest)" }} /><i style={{ width: `${(s.extra.rem / s.value) * 100}%`, background: "var(--swim)" }} /></span>
          <small>Deep {f(s.extra.deep, 1)} h, core {f(s.extra.core, 1)} h, REM {f(s.extra.rem, 1)} h{s.extra.awake ? `, awake ${f(s.extra.awake * 60)} min` : ""}</small></> : null}
        {s.key === "hr" && s.extra ? <small>Ranged from {s.extra.min} to {s.extra.max}</small> : null}</div>
      <div className="bib v">{s.text || f(s.value, s.digits)}<small>{s.unit}</small></div></div>)}</div></section>) : null;

  return (<main className="shell">
    <div className="dayhead">
      <div><h1>{weekdayLong(date)}</h1><div className="when">{pretty(date)}, {date.slice(0, 4)}{date === t ? ", today so far" : ""}</div></div>
      <div className="daynav"><a className="btn sm" href={`/day/${addDays(date, -1)}`} aria-label="Previous day">‹ Earlier</a>{date < t ? <a className="btn sm" href={`/day/${addDays(date, 1)}`} aria-label="Next day">Later ›</a> : null}<a className="btn sm" href={`/enter?d=${date}`}>Add by hand</a></div>
    </div>
    <div className="cols">
      <div>
        {p.ai || read || !hasData ? <Read date={date} initial={read} ready={cfg.anthropic} hasData={hasData} key={date} /> : <AiAsk on={false} />}
        <section className="panel"><h2 className="head t-move">Training</h2>
          {burn || wkKcal ? <div className="macros" style={{ marginTop: 10 }}>
            {burn ? <div><b className="bib">{f(burn.value)}</b>kcal burned, whole day</div> : null}
            {active ? <div><b className="bib">{f(active.value)}</b>{burn ? "from moving" : "kcal from moving"}</div> : null}
            {wkKcal ? <div><b className="bib">{f(wkKcal)}</b>in {shown.filter((w) => w.kcal).length === 1 ? "the workout" : "workouts"}</div> : null}
          </div> : null}
          {burn && date === t ? <p className="small mute" style={{ marginTop: 6 }}>Today's total is still climbing.</p> : null}
          <div style={{ marginTop: 14 }}>
            {shown.map((w) => { const sp = sportOf(w); return (<div className="slab" key={w.id}>
              <div className="block" style={{ background: color(sp) }}><SportIcon sport={sp} /><div><div className="bib">{w.durationMin}</div><small>min</small></div></div>
              <div className="what"><h3>{w.name}</h3>
                <p style={{ color: "var(--foam)" }}>{[w.distance ? `${f(w.distance, w.distanceUnit === "yd" ? 0 : 2)} ${w.distanceUnit}` : null, pace(w.durationMin, w.distance || 0, sp), w.kcal ? `${f(w.kcal)} kcal` : null].filter(Boolean).join(", ") || "No distance recorded"}</p>
                <p>{[w.avgHr ? `Heart rate averaged ${w.avgHr}` : null, w.maxHr ? `peaked at ${w.maxHr}` : null, w.elevFt ? `${f(w.elevFt)} ft of climbing` : null, w.load ? `training load ${w.load}` : null, w.te ? `aerobic effect ${f(w.te, 1)} of 5` : null, w.place ? `in ${w.place}` : null, w.steps ? `${f(w.steps)} steps` : null, w.src === "hand" ? "entered by hand" : `started ${clock(w.start)}`].filter(Boolean).join(", ")}</p>
                {w.src === "hand" ? <RemoveWorkout date={date} id={w.id} /> : null}
                {w.splits?.length ? <details className="splits" open={sp === "Run"}><summary>Mile splits</summary>
                  <div className="sp-grid">{w.splits.map(([sec, mi, hr], k) => { const full = mi >= 0.97; const per = sec / mi; return <div key={k} className="sp"><span className="mute">{full ? `Mile ${k + 1}` : `Last ${f(mi, 2)} mi`}</span>
                    <b>{sp === "Bike" ? `${f(mi / (sec / 3600), 1)} mph` : `${Math.floor((full ? sec : per) / 60)}:${String(Math.round((full ? sec : per) % 60)).padStart(2, "0")}`}</b><span className="mute">{!full && sp !== "Bike" ? "pace" : ""}{hr ? ` ${hr} bpm` : ""}</span></div>; })}</div></details> : null}</div></div>); })}
            {!shown.length ? <p className="mute">No workout was recorded.</p> : null}
            {v.reports.map((r, i) => <p key={i} className="small" style={{ marginTop: 12 }}><span className="pill" style={{ background: color(r.sport) }} />Plan: {label(r.sport).toLowerCase()}, {r.min} min. {r.status === "done" ? <span style={{ color: "var(--fuel)", fontWeight: 700 }}><Check /> {r.verdict}</span> : r.status === "missed" ? "Not recorded." : "Still to do."} <span className="mute">{r.text}</span></p>)}
            {(log?.extras || []).map((x) => <p key={x.id} className="small" style={{ marginTop: 12 }}><span className="pill" style={{ background: color(x.kind) }} />Optional routine: {x.name}, {x.min} min.</p>)}
            {v.workouts.length || planned.length < v.reports.length || (log?.extras || []).length || log?.feel || log?.note ? <Feel date={date} feel={log?.feel} note={log?.note} key={date + "f"} /> : null}
          </div>
          <p className="small mute" style={{ marginTop: 14 }}>Before this day: {hm(v.load.week)} of training in the prior week, {hm(v.load.month)} in the prior four.</p>
        </section>
        <section className="panel"><h2 className="head t-food">Food</h2>
          {food.length ? <><div className="macros" style={{ marginTop: 10 }}><div><b className="bib">{f(totals.kcal)}</b>kcal</div><div><b className="bib">{f(totals.protein)}</b>g protein</div><div><b className="bib">{f(totals.carbs)}</b>g carbs</div><div><b className="bib">{f(totals.fat)}</b>g fat</div></div>
            <div style={{ marginTop: 8 }}>{food.map((e) => <div className="meal" key={e.id}>{e.photo ? <img src={`/api/photo/${e.id}`} alt="" /> : <span className="ph"><Bowl /></span>}
              <div><div className="t">{e.title}</div><div className="small mute">{e.time}</div></div><div className="bib k">{f(e.totals.kcal * (e.scale ?? 1))}<small>kcal</small></div></div>)}</div></>
            : <p className="mute" style={{ marginTop: 8 }}>Nothing was logged.{date === t ? <> <a className="link" href="/log">Log a meal</a></> : null}</p>}
        </section>
      </div>
      <div>
        <Rows icon="body" title="Body" items={body} />
        <Rows icon="bed" title="Sleep and recovery" items={rest} />
        <Rows icon="flame" title="Movement" items={move} />
        <Rows icon="heart" title="Everything else recorded" items={v.others} />
        {!v.stats.length ? <section className="panel"><h2 className="head t-heart">Numbers</h2><p className="mute" style={{ marginTop: 8 }}>No health data came in for this day.</p></section> : null}
      </div>
    </div>
  </main>);
}
