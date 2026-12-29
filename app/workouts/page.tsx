import { loadDays, loadSettings } from "@/lib/data";
import { today, addDays, weekday, pretty, mondayOf, hm } from "@/lib/dates";
import { ALL, SESSIONS, WEEKS, weekOf, color, label, report } from "@/lib/plan";
import { FEEL } from "@/lib/types";
import { Check } from "../icons";
import { Optional } from "../today-client";
import { Follow } from "./follow";
export const dynamic = "force-dynamic";

export default async function Workouts() {
  const follow = (await loadSettings()).followPlan; // without it the plan is only something to read, with nothing counted as missed
  const t = today();
  const cur = weekOf(t)?.week ?? 1;
  const mon = mondayOf(t);
  // load this week and last week so reports can be shown
  const span = Array.from({ length: 14 }, (_, i) => addDays(mon, i - 7));
  const rows = await loadDays(span);
  const by = Object.fromEntries(rows.map((r) => [r.date, r]));
  const rep = (d: string) => SESSIONS.filter((s) => s.date === d).map((s) => report(s, by[d]?.day?.workouts || [], by[d]?.log || null, t));
  const weekReport = (start: string) => {
    const ds = Array.from({ length: 7 }, (_, i) => addDays(start, i)).filter((d) => d <= t);
    const reps = ds.flatMap(rep);
    const done = reps.filter((r) => r.status === "done");
    const feels = ds.map((d) => by[d]?.log?.feel).filter((x): x is number => !!x);
    const extras = ds.flatMap((d) => by[d]?.log?.extras || []);
    return { planned: reps.length, done: done.length, missed: reps.filter((r) => r.status === "missed").length, min: done.reduce((a, r) => a + (r.actualMin || 0), 0), plannedMin: reps.reduce((a, r) => a + r.min, 0),
      feel: feels.length ? feels.reduce((a, b) => a + b, 0) / feels.length : null, extras };
  };
  const last = follow && addDays(mon, -7) >= WEEKS[0].start ? weekReport(addDays(mon, -7)) : null;
  const now = follow && t >= WEEKS[0].start ? weekReport(mon) : null;
  const Rep = ({ title, r }: { title: string; r: NonNullable<typeof now> }) => (
    <section className="panel"><h2 className="head">{title}</h2>
      <div className="macros" style={{ marginTop: 12 }}>
        <div><b className="bib">{r.done}/{r.planned}</b>sessions done</div>
        <div><b className="bib">{hm(r.min)}</b>of {hm(r.plannedMin)} planned</div>
        {r.extras.length ? <div><b className="bib">{r.extras.length}</b>optional routine{r.extras.length > 1 ? "s" : ""}</div> : null}
        {r.feel ? <div><b className="bib">{FEEL[Math.round(r.feel)]}</b>average feel</div> : null}
      </div>
      <p className="small mute" style={{ marginTop: 10 }}>{r.planned === 0 ? "No core sessions yet." : r.missed === 0 ? "Nothing missed." : `${r.missed} session${r.missed > 1 ? "s" : ""} not recorded. They're gone, so don't stack them onto another day.`}</p>
    </section>);

  return (<main className="shell">
    <div className="dayhead"><div><h1>Workouts</h1><div className="when">{follow ? "Mon, Tue, Thu and a long Friday. Wed, Sat and Sun are yours to pick." : "Pick a routine for today, or follow the 2027 triathlon plan."}</div></div>{follow ? null : <a className="btn sm" href="/enter">Add a workout</a>}</div>
    <div className="cols">
      <div>
        {follow ? null : <><section className="panel"><h2 className="head">Pick something for today</h2><div style={{ marginTop: 8 }}><Optional date={t} extras={by[t]?.log?.extras || []} sunday={false} /></div></section>
          <section className="panel nudge"><div><h2 className="head">2027 triathlon plan</h2><p className="small mute" style={{ marginTop: 4 }}>Two races, and a decision on a third by June. Follow it and each session shows up on your Today page. Your own plan can go here later.</p></div><Follow on={false} /></section></>}
        {WEEKS.filter((w) => w.week >= cur - 1).map((w) => {
          const days = ALL.filter((s) => s.week === w.week);
          return (<details key={w.week} className="panel wk" open={!follow ? undefined : w.week === cur || (w.week === cur + 1 && weekday(t) === "Sun") || undefined}>
            <summary><span><span className="head">Week {w.week}</span> <span className="small mute">{pretty(w.start)} · {w.phase} · {w.kind}</span></span><span className="bib">{hm(w.core)}</span></summary>
            {w.note ? <p className="small mute" style={{ margin: "8px 0 4px" }}>{w.note}</p> : null}
            {days.map((s, i) => { const r = follow && s.sport !== "Off" && s.sport !== "Optional" ? report(s, by[s.date]?.day?.workouts || [], by[s.date]?.log || null, t) : null;
              return (<div className="sess" key={i} style={{ opacity: s.sport === "Off" ? 0.6 : 1 }}>
                <span className="mute">{weekday(s.date)} {pretty(s.date).split(" ")[1]}</span>
                <i style={{ background: s.sport === "Optional" || s.sport === "Off" ? "transparent" : color(s.sport), border: s.sport === "Optional" ? "2px dotted var(--mute)" : undefined }} />
                <span>{s.sport === "Off" || s.sport === "Optional" ? null : <strong style={{ fontStretch: "88%" }}>{label(s.sport)}. </strong>}<span className={s.sport === "Optional" || s.sport === "Off" ? "mute" : ""}>{s.text}</span>
                  {r?.status === "done" ? <span className="done-tag"><Check /> {r.verdict}</span> : r?.status === "missed" ? <span className="opt-tag">Not recorded</span> : null}</span>
                <span className="bib m">{s.min || ""}</span>
              </div>); })}
          </details>);
        })}
      </div>
      <div>
        {now ? <Rep title="This week so far" r={now} /> : !follow ? null : <section className="panel"><h2 className="head">Reports start with the plan</h2><p className="mute small" style={{ marginTop: 8 }}>Once you train, each session shows planned against actual here and on Today, with a weekly total.</p></section>}
        {last ? <Rep title="Last week" r={last} /> : null}
        <section className="panel"><h2 className="head">House rules</h2>
          <ul style={{ margin: "10px 0 0", paddingLeft: 18, fontSize: 14.5, color: "var(--mute)", display: "grid", gap: 6 }}>
            <li>Bad week? Keep Friday and Monday. Drop the rest first.</li>
            <li>Z2 means you can talk in full sentences.</li>
            <li>One HIIT pick a week at most, and not on Sunday.</li>
            <li>One swim a week is thin for a 1.5 km swim. From March, an easy extra swim on Saturday is the best use of an optional day.</li>
            <li>Decide on Augusta by Jun 1.</li>
          </ul></section>
        {follow ? <section className="panel"><h2 className="head">Following this plan</h2><p className="small mute" style={{ marginTop: 6 }}>Its sessions and races show on your Today page.</p><Follow on /></section> : null}
      </div>
    </div>
  </main>);
}
