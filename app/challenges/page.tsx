import { readJson } from "@/lib/store";
import { me } from "@/lib/people";
import { OWNER } from "@/lib/auth";
import { today, addDays, mondayOf, pretty, weekday, daysUntil, hm } from "@/lib/dates";
import { loadGroup, total, dayStreak, weekStreak, badges, seasonStart, scoreOf, moved, CH_FILE, UNIT, STEP_DAY, type ChallengeDoc } from "@/lib/challenge";
import { New, Buttons } from "./forms";
import { Check } from "../icons";
export const dynamic = "force-dynamic";
const f = (n: number) => Math.round(n).toLocaleString("en-US");

export default async function Challenges({ searchParams }: { searchParams: Promise<{ by?: string }> }) {
  const p = await me(), t = today(), mon = mondayOf(t), sp = await searchParams;
  const by = sp.by === "workouts" || sp.by === "minutes" ? sp.by : "steps";
  const [group, doc] = await Promise.all([loadGroup(t), readJson<ChallengeDoc>(CH_FILE).then((r) => r.data).catch(() => null)]);
  const mine = group.find((g) => g.id === p.id)!, name = (g: { id: string; name: string }) => (g.id === p.id ? "You" : g.name);
  const week = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const board = group.map((g) => { const w = total(g.log, mon, t), on = by === "steps" ? g.share.steps : g.share.workouts; return { g, on, v: by === "steps" ? w.steps : by === "workouts" ? w.n : w.min }; }).sort((a, b) => +b.on - +a.on || b.v - a.v);
  const top = Math.max(1, ...board.map((b) => b.v)), show = (v: number) => (by === "minutes" ? hm(v) : f(v));
  const all = (doc?.items || []).sort((a, b) => a.end.localeCompare(b.end)), live = all.filter((c) => c.end >= t), past = all.filter((c) => c.end < t).reverse().slice(0, 6);
  const got = badges(mine.log, t), won = got.filter((b) => b.on), season = seasonStart(t), streak = dayStreak(mine.log, t), weeks = weekStreak(mine.log, t);

  const Card = ({ c }: { c: (typeof all)[number] }) => {
    const rows = group.filter((g) => c.joined.includes(g.id)).map((g) => ({ g, v: scoreOf(c, g.log, t), off: c.kind === "steps" || c.kind === "days" ? !g.share.steps : !g.share.workouts })).sort((a, b) => b.v - a.v);
    const sum = rows.reduce((a, r) => a + r.v, 0), over = c.end < t, soon = c.start > t, left = daysUntil(c.end) + 1;
    return (<section className="panel ch"><div className="ch-head"><div><h3 className="head">{c.title}</h3>
        <p className="small mute" style={{ marginTop: 3 }}>{c.together ? "Together: " : "Each: "}{f(c.target)} {c.kind === "days" ? `days of ${f(c.daily || STEP_DAY)} steps` : UNIT[c.kind]}. {soon ? `Starts ${pretty(c.start)}` : over ? `Ended ${pretty(c.end)}` : left === 1 ? "Last day" : `${left} days left`}.</p></div>
        {c.together ? <div className="bib ch-val">{Math.min(100, Math.floor((sum / c.target) * 100))}<small>%</small></div> : null}</div>
      {c.together ? <><div className="teambar" role="img" aria-label={`${f(sum)} of ${f(c.target)}`}>{rows.filter((r) => r.v).map((r) => <i key={r.g.id} style={{ width: `${(r.v / Math.max(sum, c.target)) * 100}%`, background: r.g.color }} />)}</div>
        <div className="legend">{rows.map((r) => <span key={r.g.id}><i style={{ background: r.g.color }} />{name(r.g)} {r.off ? "not sharing" : f(r.v)}</span>)}</div></>
        : <div style={{ marginTop: 10 }}>{rows.map((r) => <div className="race-row" key={r.g.id}><span className="who">{name(r.g)}</span><span className="track"><i style={{ width: `${Math.min(100, (r.v / c.target) * 100)}%`, background: r.g.color }} /></span><span className="amt">{r.off ? "not sharing" : r.v >= c.target ? <span className="done-tag" style={{ margin: 0 }}><Check />{f(r.v)}</span> : f(r.v)}</span></div>)}</div>}
      {!rows.length ? <p className="small mute" style={{ marginTop: 10 }}>Nobody's in yet.</p> : null}
      <Buttons id={c.id} title={c.title} joined={c.joined.includes(p.id)} canRemove={c.by === p.id || p.id === OWNER} over={over} /></section>);
  };

  return (<main className="shell">
    <div className="dayhead"><div><h1>Challenges</h1><div className="when">Week of {pretty(mon)}. The board resets every Monday.</div></div></div>
    <div className="cols">
      <div>
        <section className="hero" style={{ display: "block" }}>
          <div className="ch-head"><h2 className="head t-chart">This week</h2><nav className="chips" aria-label="Rank by">{(["steps", "workouts", "minutes"] as const).map((k) => <a key={k} className={"chip" + (k === by ? " on" : "")} href={k === "steps" ? "/challenges" : `/challenges?by=${k}`} aria-current={k === by || undefined}>{k === "minutes" ? "Time" : k === "steps" ? "Steps" : "Workouts"}</a>)}</nav></div>
          <ol className="board">{board.map(({ g, on, v }, i) => <li key={g.id}><span className="bib pos">{on && v ? i + 1 : ""}</span><div><div className="row"><strong>{name(g)}</strong><span className="bib big">{on ? show(v) : ""}{on ? null : <small className="mute">not sharing</small>}</span></div><span className="track"><i style={{ width: `${on ? (v / top) * 100 : 0}%`, background: g.color }} /></span></div></li>)}</ol>
          {group.length < 2 ? <p className="small mute" style={{ marginTop: 14 }}>{p.id === OWNER ? <>You're the only one here so far. <a className="link" href="/you">Invite people</a></> : "Nobody else has joined yet."}</p> : null}
        </section>
        {live.map((c) => <Card key={c.id} c={c} />)}
        <New today={t} first={!live.length} />
        {past.length ? <><h2 className="head" style={{ margin: "26px 4px 12px" }}>Finished</h2>{past.map((c) => <Card key={c.id} c={c} />)}</> : null}
      </div>
      <div>
        <section className="panel"><h2 className="head t-flame">Streaks</h2>
          <div className="macros" style={{ marginTop: 14, gap: 30 }}><div><b className="bib" style={{ fontSize: 44 }}>{streak}</b>day{streak === 1 ? "" : "s"} moving</div><div><b className="bib" style={{ fontSize: 44 }}>{weeks}</b>week{weeks === 1 ? "" : "s"} with 3 workouts</div></div>
          <div className="dots">{week.map((d) => <span key={d} className={(moved(mine.log[d]) ? "on" : "") + (d === t ? " cur" : "")} aria-label={`${weekday(d)}: ${moved(mine.log[d]) ? "moved" : d > t ? "to come" : "not yet"}`}><i />{weekday(d).slice(0, 1)}</span>)}</div>
          <p className="small mute" style={{ marginTop: 12 }}>A day counts with any workout, or {f(STEP_DAY)} steps.</p>
          {group.length > 1 ? <div style={{ marginTop: 10 }}>{group.filter((g) => g.id !== p.id && (g.share.steps || g.share.workouts)).map((g) => { const s = dayStreak(g.log, t); return <div className="status" key={g.id}><span className="dot" style={{ background: g.color }} /><span>{g.name}</span><span className="mute" style={{ marginLeft: "auto" }}>{s} day{s === 1 ? "" : "s"}</span></div>; })}</div> : null}
        </section>
        <section className="panel"><div className="ch-head"><h2 className="head t-trophy">{season.slice(0, 4)} badges</h2><span className="small mute">{won.length} of {got.length}</span></div>
          {season > t ? <p className="small mute" style={{ marginTop: 6 }}>Counting starts January 1, from zero for everyone.</p> : null}
          <div className="badges">{got.map((b) => <div key={b.id} className={"badge" + (b.on ? " won" : "")}><span className="ring" style={{ "--p": `${(b.have / b.need) * 100}%` } as React.CSSProperties}><b>{b.on ? <Check /> : `${Math.floor((b.have / b.need) * 100)}%`}</b></span><strong>{b.name}</strong><small>{b.on ? `Earned ${pretty(b.on)}` : b.how}</small></div>)}</div>
          {group.length > 1 ? <div style={{ marginTop: 12 }}>{group.filter((g) => g.id !== p.id).map((g) => <div className="status" key={g.id}><span className="dot" style={{ background: g.color }} /><span>{g.name}</span><span className="mute" style={{ marginLeft: "auto" }}>{badges(g.log, t).filter((b) => b.on).length} badges</span></div>)}</div> : null}
        </section>
      </div>
    </div>
  </main>);
}
