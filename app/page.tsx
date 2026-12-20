import { loadDays, loadSettings, configStatus } from "@/lib/data";
import { readJson } from "@/lib/store";
import { today, lastNDays, addDays, weekday, pretty, daysUntil } from "@/lib/dates";
import { sumTotals } from "@/lib/types";
import { SESSIONS, weekOf, matchDay, sportOf } from "@/lib/plan";
import { Line, Bars } from "./charts";
export const dynamic = "force-dynamic";

const RACES = [{ name: "Tri Montgomery sprint", date: "2027-05-01" }, { name: "Brett Robinson Olympic", date: "2027-09-11" }, { name: "Augusta 70.3", date: "2027-09-26" }];
const fmt = (v?: number, d = 0) => (v == null || !Number.isFinite(v) ? "–" : v.toLocaleString("en-US", { maximumFractionDigits: d }));

export default async function Page() {
  const cfg = configStatus();
  if (!cfg.blob) return <main className="wrap"><h1>Almost there</h1><p>Storage isn't connected yet. Open <a href="/setup">Setup</a>.</p></main>;
  const t = today();
  const dates = lastNDays(56, t);
  const [rows, settings, raw] = await Promise.all([loadDays(dates), loadSettings(), readJson<any>("raw/latest.json").catch(() => ({ data: null }))]);
  const by = Object.fromEntries(rows.map((r) => [r.date, r]));
  const T = by[t];
  const food = sumTotals(T.food?.entries || []);
  const m = (date: string, k: string) => by[date]?.day?.metrics?.[k]?.value;
  const latest = (k: string) => { for (let i = dates.length - 1; i >= 0; i--) { const v = m(dates[i], k); if (v != null) return { v, date: dates[i] }; } return null; };
  const burned = (m(t, "activeKcal") || 0) + (m(t, "basalKcal") || 0);
  const weight = latest("weight"), rhr = latest("restingHr"), sleep = latest("sleep"), hrv = latest("hrv");

  const last30 = dates.slice(-30);
  const lbl = [pretty(last30[0]), pretty(last30[29])];
  const kIn = last30.map((d) => { const e = by[d].food?.entries; return e?.length ? Math.round(sumTotals(e).kcal) : null; });
  const kOut = last30.map((d) => { const a = m(d, "activeKcal"), b = m(d, "basalKcal"); return a || b ? Math.round((a || 0) + (b || 0)) : null; });
  const prot = last30.map((d) => { const e = by[d].food?.entries; return e?.length ? Math.round(sumTotals(e).protein) : null; });

  // training: this week (Mon-Sun)
  const dow = (new Date(t + "T12:00:00Z").getUTCDay() + 6) % 7;
  const mon = addDays(t, -dow);
  const week = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const wk = weekOf(t);
  const plannedMin = week.flatMap((d) => SESSIONS.filter((s) => s.date === d && s.sport !== "Off" && !s.text.startsWith("OPTIONAL"))).reduce((a, s) => a + s.min, 0);
  const doneMin = week.reduce((a, d) => a + (by[d]?.day?.workouts || []).reduce((x, w) => x + w.durationMin, 0), 0);
  // weekly training minutes, last 8 weeks
  const weeks8 = Array.from({ length: 8 }, (_, i) => addDays(mon, (i - 7) * 7));
  const wkDone = weeks8.map((s) => Array.from({ length: 7 }, (_, i) => addDays(s, i)).reduce((a, d) => a + (by[d]?.day?.workouts || []).reduce((x, w) => x + w.durationMin, 0), 0) / 60);
  const wkPlan = weeks8.map((s) => SESSIONS.filter((x) => x.date >= s && x.date <= addDays(s, 6) && x.sport !== "Off" && !x.text.startsWith("OPTIONAL")).reduce((a, x) => a + x.min, 0) / 60);
  const todayPlan = matchDay(t, T.day?.workouts || []);
  const syncedAt = raw?.data?.receivedAt ? new Date(raw.data.receivedAt).toLocaleString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : null;

  return (<main className="wrap">
    <h1>{weekday(t)}, {pretty(t)}</h1>
    <div className="sub">{wk ? `Week ${wk.week} · ${wk.phase.replace(/^\d /, "")} · ${wk.kind}` : "Plan starts Dec 21"} · Health data {syncedAt ? `synced ${syncedAt}` : "not synced yet"}</div>
    <div className="chips">{RACES.map((r) => <span key={r.name} className="pill">{r.name}: {daysUntil(r.date)} days</span>)}</div>

    <div className="tiles">
      <Tile k="Eaten" v={fmt(food.kcal)} s={`of ${fmt(settings.kcalTarget)} kcal`} pct={food.kcal / settings.kcalTarget} />
      <Tile k="Protein" v={`${fmt(food.protein)} g`} s={`of ${settings.proteinTarget} g`} pct={food.protein / settings.proteinTarget} />
      <Tile k="Burned" v={burned ? fmt(burned) : "–"} s="active + resting kcal" />
      <Tile k="Steps" v={fmt(m(t, "steps"))} s="today" />
      <Tile k="Sleep" v={sleep ? `${fmt(sleep.v, 1)} h` : "–"} s={sleep ? pretty(sleep.date) : "no data"} />
      <Tile k="Resting HR" v={rhr ? fmt(rhr.v) : "–"} s={hrv ? `HRV ${fmt(hrv.v)} ms` : "bpm"} />
      <Tile k="Weight" v={weight ? `${fmt(weight.v, 1)}` : "–"} s={weight ? (settings.weightGoal ? `goal ${settings.weightGoal}` : pretty(weight.date)) : "no data"} />
    </div>

    <div className="grid g2">
      <section className="card"><h2>Today's training</h2>
        {todayPlan.length === 0 ? <div className="sub">Rest day on the plan.</div> : todayPlan.map((s, i) => (
          <div className="row" key={i}><span className={"pill " + (s.sport === "RACE" ? "race" : s.done ? "ok" : "")}>{s.done ? "done" : s.sport}</span><span className="t">{s.min ? `${s.min} min · ` : ""}{s.text}</span></div>))}
        {(T.day?.workouts || []).map((w) => <div className="row" key={w.id}><span className="pill ok">{sportOf(w)}</span><span className="t">{w.name} · {w.durationMin} min{w.distance ? ` · ${fmt(w.distance, 1)} ${w.distanceUnit || ""}` : ""}{w.avgHr ? ` · ${fmt(w.avgHr)} bpm` : ""}</span></div>)}
      </section>
      <section className="card"><h2>This week · {fmt(doneMin / 60, 1)} of {fmt(plannedMin / 60, 1)} h</h2>
        <div className="week">{week.map((d) => {
          const p = matchDay(d, by[d]?.day?.workouts || []);
          return <div key={d} className={"d" + (d === t ? " today" : "")}><div className="n">{weekday(d)}</div>
            {p.length ? p.map((s, i) => <div key={i} style={{ opacity: s.text.startsWith("OPTIONAL") ? 0.6 : 1 }}>{s.done ? "✓ " : ""}{s.sport}</div>) : <div className="n">off</div>}</div>;
        })}</div>
        {wk?.note ? <p className="sub">{wk.note}</p> : null}
      </section>

      <section className="card"><h2>Calories in vs out · 30 days</h2><Bars values={kIn} values2={kOut} labels={lbl} target={settings.kcalTarget} />
        <div className="sub">Green is eaten, tan is burned. Dashed line is your target.</div></section>
      <section className="card"><h2>Protein · 30 days</h2><Bars values={prot} labels={lbl} target={settings.proteinTarget} /></section>
      <section className="card"><h2>Weight · 8 weeks</h2><Line values={dates.map((d) => m(d, "weight") ?? null)} labels={[pretty(dates[0]), pretty(t)]} target={settings.weightGoal} /></section>
      <section className="card"><h2>Resting heart rate · 8 weeks</h2><Line values={dates.map((d) => m(d, "restingHr") ?? null)} labels={[pretty(dates[0]), pretty(t)]} /></section>
      <section className="card"><h2>Training hours by week</h2><Bars values={wkDone} values2={wkPlan} labels={[pretty(weeks8[0]), pretty(weeks8[7])]} />
        <div className="sub">Green is done, tan is planned core hours.</div></section>
      <section className="card"><h2>Eaten today</h2>
        {(T.food?.entries || []).length === 0 ? <div className="sub">Nothing logged yet. <a href="/log">Log a meal</a>.</div> :
          T.food!.entries.map((e) => <div className="row" key={e.id}><span className="t">{e.time} · {e.title}</span><span className="sub">{fmt(e.totals.kcal * (e.scale ?? 1))} kcal · {fmt(e.totals.protein * (e.scale ?? 1))} g P</span></div>)}
        <div className="sub" style={{ marginTop: 8 }}>Carbs {fmt(food.carbs)} g · Fat {fmt(food.fat)} g · Fiber {fmt(food.fiber)} g</div>
      </section>
    </div>
    {!cfg.anthropic || !cfg.ingest ? <p className="sub">Setup isn't finished: {[!cfg.anthropic && "food photos", !cfg.ingest && "health sync"].filter(Boolean).join(" and ")} still need a key. <a href="/setup">Setup</a></p> : null}
    <a className="btn primary fab" href="/log">+ Food</a>
  </main>);
}
function Tile({ k, v, s, pct }: { k: string; v: string; s?: string; pct?: number }) {
  return <div className="card tile"><div className="k">{k}</div><div className="v">{v}</div>{s ? <div className="s">{s}</div> : null}
    {pct != null && Number.isFinite(pct) ? <div className="meter"><i style={{ width: `${Math.min(100, Math.round(pct * 100))}%` }} /></div> : null}</div>;
}
