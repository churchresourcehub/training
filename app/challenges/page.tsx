import { readJson } from "@/lib/store";
import { me, loadPeople, nameOf } from "@/lib/people";
import { sunOf } from "@/lib/sun";
import { pushKeys } from "@/lib/push";
import { Scene, GoalBars, sunWords } from "../sunrise";
import { Bell, Device } from "../alerts";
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
  const [people, group, doc] = await Promise.all([loadPeople(), loadGroup(t, p.id), readJson<ChallengeDoc>(CH_FILE).then((r) => r.data).catch(() => null)]);
  const others = people.filter((x) => x.joined && x.id !== p.id), [sun, suns, key] = await Promise.all([sunOf(p, t, "self"), Promise.all(others.map((x) => sunOf(x, t, "friend"))), others.length ? pushKeys().then((k) => k.pub).catch(() => "") : ""]);
  const friends = others.map((x, i) => { const g = group.find((y) => y.id === x.id)!, m = g.log[t]; return { id: x.id, name: nameOf(x), sun: suns[i], open: g.share.steps || g.share.workouts || !!suns[i].goals.length, rep: [g.share.steps ? `${f(m?.steps || 0)} steps` : "", g.share.workouts ? (m?.n ? `${m.n} workout${m.n === 1 ? "" : "s"}, ${m.min} min` : "no workout yet") : ""].filter(Boolean).join(", ") }; });
  const full = [...(sun.full ? ["You"] : []), ...friends.filter((x) => x.sun.full).map((x) => x.name)];
  const mine = group.find((g) => g.id === p.id)!, name = (g: { id: string; name: string }) => (g.id === p.id ? "You" : g.name);
  const week = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const board = group.map((g) => { const w = total(g.log, mon, t), seen = by === "steps" ? g.share.steps : g.share.workouts, on = seen || g.id === p.id; return { g, on, seen, v: by === "steps" ? w.steps : by === "workouts" ? w.n : w.min }; }).sort((a, b) => +b.on - +a.on || b.v - a.v);
  const top = Math.max(1, ...board.map((b) => b.v)), show = (v: number) => (by === "minutes" ? hm(v) : f(v));
  const all = (doc?.items || []).sort((a, b) => a.end.localeCompare(b.end)), live = all.filter((c) => c.end >= t), past = all.filter((c) => c.end < t).reverse().slice(0, 6);
  const got = badges(mine.log, t), won = got.filter((b) => b.on), season = seasonStart(t), streak = dayStreak(mine.log, t), weeks = weekStreak(mine.log, t);

  const Card = ({ c }: { c: (typeof all)[number] }) => {
    const rows = group.filter((g) => c.joined.includes(g.id)).map((g) => { const off = c.kind === "steps" || c.kind === "days" ? !g.share.steps : !g.share.workouts; return { g, off, v: off ? 0 : scoreOf(c, g.log, t) }; }).sort((a, b) => b.v - a.v);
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
    {!p.sharedAt ? <section className="panel nudge"><div><h2 className="head">Choose what friends can see</h2><p className="small mute" style={{ marginTop: 4 }}>There are now switches for sleep, food, weight and more. Until you save yours, friends see only {p.share.steps && p.share.workouts ? "your steps, your workouts and recipes you add" : "what you shared before"}.</p></div><a className="btn go sm" href="/you#sharing">Choose</a></section> : null}
    <div className="cols">
      <div>
        <section className="panel day"><Scene frac={sun.frac} full={sun.full} label={`Today: ${sunWords(sun)}`} /><div className="in">
          <div className="ch-head"><h2 className="head">{sun.full ? "You have a full sun today" : "Raise the sun"}</h2><a className="link small" href="/you#goals">Change goals</a></div>
          <p className="small mute" style={{ marginTop: 4 }}>{sun.full ? "Every goal met." : "Meet every goal before midnight for a full sun."}</p>
          <GoalBars goals={sun.goals} />
          <p className="small" style={{ marginTop: 16 }}><strong>Full suns today:</strong> {full.length ? full.join(", ") : "none yet"}</p></div></section>
        <section className="panel" style={{ marginBottom: 14 }}><h2 className="head">Friends</h2>
          {friends.length ? <><div style={{ marginTop: 6 }}>{friends.map((x) => <div className="fr" key={x.id}><Scene small frac={x.sun.frac} full={x.sun.full} label="" /><a href={`/friends/${x.id}`}><strong>{x.name}</strong><span className="rep">{sunWords(x.sun)}{x.rep ? `. ${x.rep.charAt(0).toUpperCase()}${x.rep.slice(1)}` : x.sun.goals.length ? "" : " or activity"}</span></a>
            {x.sun.hidden.length || !x.sun.goals.length ? null : <Bell id={x.id} name={x.name} on={!!p.alerts?.includes(x.id)} />}</div>)}</div>{key ? <Device keyPub={key} any={!!p.alerts?.length} /> : null}</>
            : <p className="small mute" style={{ marginTop: 8 }}>{p.id === OWNER ? <>Nobody else has joined yet. <a className="link" href="/you">Invite people</a></> : "Nobody else has joined yet."}</p>}</section>
        <section className="hero" style={{ display: "block" }}>
          <div className="ch-head"><h2 className="head t-chart">This week</h2><nav className="chips" aria-label="Rank by">{(["steps", "workouts", "minutes"] as const).map((k) => <a key={k} className={"chip" + (k === by ? " on" : "")} href={k === "steps" ? "/challenges" : `/challenges?by=${k}`} aria-current={k === by || undefined}>{k === "minutes" ? "Time" : k === "steps" ? "Steps" : "Workouts"}</a>)}</nav></div>
          <ol className="board">{board.map(({ g, on, seen, v }, i) => <li key={g.id}><span className="bib pos">{on && v ? i + 1 : ""}</span><div><div className="row"><strong>{name(g)}{on && !seen ? <small className="mute" style={{ fontWeight: 400 }}> (only you see this)</small> : null}</strong><span className="bib big">{on ? show(v) : ""}{on ? null : <small className="mute">not sharing</small>}</span></div><span className="track"><i style={{ width: `${on ? (v / top) * 100 : 0}%`, background: g.color }} /></span></div></li>)}</ol>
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
          <div className="badges">{got.map((b) => <div key={b.id} className={"badge" + (b.on ? " won" : "")}><span className="track"><i style={{ width: `${(b.have / b.need) * 100}%`, background: b.on ? "var(--sun)" : "var(--rest)" }} /></span><strong>{b.name}</strong><small>{b.on ? `Earned ${pretty(b.on)}` : b.how}</small></div>)}</div>
          {group.length > 1 ? <div style={{ marginTop: 12 }}>{group.filter((g) => g.id !== p.id && (g.share.steps || g.share.workouts)).map((g) => <div className="status" key={g.id}><span className="dot" style={{ background: g.color }} /><span>{g.name}</span><span className="mute" style={{ marginLeft: "auto" }}>{badges(g.log, t).filter((b) => b.on).length} badges</span></div>)}</div> : null}
        </section>
      </div>
    </div>
  </main>);
}
