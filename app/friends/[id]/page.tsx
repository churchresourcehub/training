import { notFound } from "next/navigation";
import { me, nameOf } from "@/lib/people";
import { friend, friendDay, okDay, type FStat } from "@/lib/friends";
import { loadRecipes } from "@/lib/kitchen";
import { CATS, type Cat } from "@/lib/share";
import { FEEL } from "@/lib/types";
import { today, addDays, weekdayLong, pretty } from "@/lib/dates";
import { color, sportOf } from "@/lib/plan";
import { Scene, GoalBars, sunWords } from "../../sunrise";
import { SportIcon, Bowl } from "../../icons";
export const dynamic = "force-dynamic";
const f = (v: number, d = 0) => v.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
export default async function Friend({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ d?: string }> }) {
  const p = await me(), { id } = await params, who = await friend(p.id, id); if (!who) notFound();
  const t = today(), date = okDay((await searchParams).d, t), [v, all] = await Promise.all([friendDay(who, date), loadRecipes()]);
  const name = nameOf(who), s = v.share, mine = s.recipes ? all.filter((r) => r.by === who.id) : [], off = CATS.filter(([k]) => !s[k]), href = (d: string) => `/friends/${who.id}${d === t ? "" : `?d=${d}`}`;
  const Stats = ({ cat, title, tone, none, skip = [] }: { cat: Cat; title: string; tone: string; none: string; skip?: string[] }) => { if (!s[cat]) return null; const list: FStat[] = v.stats.filter((x) => x.cat === cat && !skip.includes(x.key));
    return <section className="panel"><h2 className={`head t-${tone}`}>{title}</h2>{list.length ? <div style={{ marginTop: 4 }}>{list.map((x) => <div className="num" key={x.key}><div className="k">{x.label}</div><div className="bib v">{f(x.value, x.digits)}<small>{x.unit}</small></div></div>)}</div> : <p className="mute" style={{ marginTop: 8 }}>{none}</p>}</section>; };
  return (<main className="shell">
    <div className="dayhead"><div><h1>{name}</h1><div className="when">{date === t ? "Today so far" : `${weekdayLong(date)}, ${pretty(date)}`}</div></div>
      <div className="daynav"><a className="btn sm" href={href(addDays(date, -1))} aria-label="Day before">‹ Earlier</a>{date < t ? <a className="btn sm" href={href(addDays(date, 1))} aria-label="Day after">Later ›</a> : null}</div></div>
    <div className="cols"><div>
      {v.sun.goals.length ? <section className="panel day"><Scene frac={v.sun.frac} full={v.sun.full} label={sunWords(v.sun)} /><div className="in"><h2 className="head">{sunWords(v.sun)}</h2><GoalBars goals={v.sun.goals} hidden={v.sun.hidden} /></div></section> : null}
      {s.workouts ? <section className="panel"><h2 className="head t-move">Workouts</h2><div style={{ marginTop: 14 }}>
        {v.workouts.map((w) => { const sp = sportOf({ name: w.name } as any); return <div className="slab" key={w.id}><div className="block" style={{ background: color(sp) }}><SportIcon sport={sp} /><div><div className="bib">{w.min}</div><small>min</small></div></div><div className="what"><h3>{w.name}</h3><p>{[w.distance ? `${f(w.distance, w.unit === "yd" ? 0 : 2)} ${w.unit}` : "", w.kcal ? `${f(w.kcal)} kcal` : "", w.hr ? `heart rate averaged ${w.hr}` : ""].filter(Boolean).join(", ") || "No distance recorded"}</p></div></div>; })}
        {v.extras.map((x) => <p key={x.id} className="small" style={{ marginTop: 10 }}><span className="pill" style={{ background: color(x.kind) }} />{x.name}, {x.min} min</p>)}
        {!v.workouts.length && !v.extras.length ? <p className="mute">No workout recorded.</p> : null}</div></section> : null}
      {s.food ? <section className="panel"><h2 className="head t-food">Food</h2>{v.totals ? <><div className="macros"><div><b className="bib">{f(v.totals.kcal)}</b>kcal</div><div><b className="bib">{f(v.totals.protein)}</b>g protein</div><div><b className="bib">{f(v.totals.carbs)}</b>g carbs</div><div><b className="bib">{f(v.totals.fat)}</b>g fat</div></div>
        <div style={{ marginTop: 8 }}>{v.meals.map((e) => <div className="meal" key={e.id}>{e.photo ? <img src={`/api/photo/${e.id}?of=${who.id}`} alt="" /> : <span className="ph"><Bowl /></span>}<div><div className="t">{e.title}</div><div className="small mute">{e.time}, {f(e.protein)} g protein</div></div><div className="bib k">{f(e.kcal)}<small>kcal</small></div></div>)}</div></> : <p className="mute" style={{ marginTop: 8 }}>Nothing logged.</p>}</section> : null}
      {s.recipes && mine.length ? <section className="panel"><h2 className="head t-food">Recipes from {name}</h2><div style={{ marginTop: 6 }}>{mine.slice(0, 12).map((r) => <a className="status" key={r.id} href={`/meals/recipes/${r.id}`}><strong>{r.title}</strong><span className="small mute" style={{ marginLeft: "auto" }}>serves {r.serves}</span></a>)}</div></section> : null}
    </div><div>
      {v.feel && (v.feel.feel || v.feel.note) ? <section className="panel"><h2 className="head t-heart">How it felt</h2><p style={{ marginTop: 8 }}>{v.feel.feel ? <strong>{FEEL[v.feel.feel]}</strong> : null}{v.feel.note ? <> "{v.feel.note}"</> : null}</p></section> : null}
      <Stats cat="steps" title="Movement" tone="flame" none="No steps yet." />
      <Stats cat="sleep" title="Sleep" tone="bed" none="No sleep recorded." />
      <Stats cat="heart" title="Heart and recovery" tone="heart" none="Nothing recorded." />
      {s.body ? <section className="panel"><h2 className="head t-body">Weight</h2>{v.weight ? <div className="num"><div className="k">Weight<small>{pretty(v.weight.date)}</small></div><div className="bib v">{f(v.weight.value, 1)}<small>lb</small></div></div> : <p className="mute" style={{ marginTop: 8 }}>No recent weigh-in.</p>}{v.stats.filter((x) => x.cat === "body" && x.key !== "weight").map((x) => <div className="num" key={x.key}><div className="k">{x.label}</div><div className="bib v">{f(x.value, x.digits)}<small>{x.unit}</small></div></div>)}</section> : null}
      {s.measure ? <section className="panel"><h2 className="head t-body">Measurements</h2>{v.measures.length ? v.measures.map((m) => <div className="num" key={m.name}><div className="k">{m.name}<small>{pretty(m.date)}</small></div><div className="bib v">{+m.value.toFixed(2)}<small>in</small></div></div>) : <p className="mute" style={{ marginTop: 8 }}>None recorded.</p>}</section> : null}
      {off.length ? <section className="panel"><h2 className="head">Not sharing</h2><p className="small mute" style={{ marginTop: 8 }}>{off.map(([, n]) => n).join(", ")}.</p></section> : null}
    </div></div></main>);
}
