import { loadDays, loadSettings } from "@/lib/data";
import { today, addDays, pretty, weekdayLong } from "@/lib/dates";
import { sumTotals } from "@/lib/types";
import { me } from "@/lib/people";
import { GoalBars } from "../sunrise";
import { AiAsk } from "../ai-ask";
import Capture, { EntryControls, ByHand } from "./capture";
export const dynamic = "force-dynamic";
const r0 = (n: number) => Math.round(n).toLocaleString("en-US");
export default async function Log({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const sp = await searchParams;
  const t = today();
  const d = sp.d && /^\d{4}-\d{2}-\d{2}$/.test(sp.d) && sp.d <= t ? sp.d : t;
  const [p, [row], settings] = await Promise.all([me(), loadDays([d]), loadSettings()]);
  const entries = row.food?.entries || [];
  const tot = sumTotals(entries);
  const pk = tot.protein * 4, ck = tot.carbs * 4, fk = tot.fat * 9, sum = pk + ck + fk || 1;
  return (<main className="shell">
    <div className="dayhead">
      <div><h1>{d === t ? "Food today" : weekdayLong(d)}</h1><div className="when">{pretty(d)} · <a className="link" href={`/log?d=${addDays(d, -1)}`}>Day before</a>{d < t ? <> · <a className="link" href={`/log?d=${addDays(d, 1)}`}>Day after</a></> : null}</div></div>
      <a className="btn sm" href="/settings">Targets</a>
    </div>
    <div className="cols flip capfirst">
      <div>
        <section className="hero" style={{ display: "block" }}>
          <GoalBars goals={[{ key: "meals", name: "Calories", color: tot.kcal > settings.kcalTarget ? "var(--run)" : "var(--bike)", have: tot.kcal, need: settings.kcalTarget, frac: Math.min(1, tot.kcal / settings.kcalTarget), done: false }, { key: "min", name: "Protein, grams", color: "var(--fuel)", have: tot.protein, need: settings.proteinTarget, frac: Math.min(1, tot.protein / settings.proteinTarget), done: tot.protein >= settings.proteinTarget }]} />
          <div className="split" aria-label="Share of calories from protein, carbs and fat"><i style={{ width: `${(pk / sum) * 100}%`, background: "var(--fuel)" }} /><i style={{ width: `${(ck / sum) * 100}%`, background: "var(--bike)" }} /><i style={{ width: `${(fk / sum) * 100}%`, background: "var(--run)" }} /></div>
          <div className="legend"><span><i style={{ background: "var(--fuel)" }} />Protein {r0(tot.protein)} g</span><span><i style={{ background: "var(--bike)" }} />Carbs {r0(tot.carbs)} g</span><span><i style={{ background: "var(--run)" }} />Fat {r0(tot.fat)} g</span><span>Fiber {r0(tot.fiber)} g</span></div>
        </section>
        <section className="panel"><p className="small mute">Photo estimates are roughest on portion size and hidden oil. Use ×½ to ×2 on a meal to correct the portion, and trust the weekly trend over any one meal.</p></section>
      </div>
      <div>
        {p.ai ? <Capture date={d} /> : <AiAsk on={false} />}
        <ByHand date={d} />
        {entries.slice().reverse().map((e) => { const s = e.scale ?? 1; return (
          <section className="panel" key={e.id}>
            <div className={e.photo ? "card-meal" : ""}>
              {e.photo ? <img src={`/api/photo/${e.id}`} alt="" /> : null}
              <div><h2 className="head">{e.title}</h2>
                <div className="small mute">{e.time}{e.note ? ` · "${e.note}"` : ""}{s !== 1 ? ` · counted as ×${s}` : ""}</div>
                <div className="macros"><div><b className="bib">{r0(e.totals.kcal * s)}</b>kcal</div><div><b className="bib">{r0(e.totals.protein * s)}</b>g protein</div><div><b className="bib">{r0(e.totals.carbs * s)}</b>g carbs</div><div><b className="bib">{r0(e.totals.fat * s)}</b>g fat</div></div>
              </div>
            </div>
            {e.items[0]?.portion === "typed in" ? null : <details style={{ marginTop: 12 }}><summary className="small mute">What Claude saw{e.confidence ? ` (${e.confidence} confidence)` : ""}</summary>
              {e.items.map((i, k) => <div className="meal" key={k} style={{ gridTemplateColumns: "1fr auto" }}><div><div className="t">{i.name}</div><div className="small mute">{i.portion}</div></div><div className="small mute">{r0(i.kcal)} kcal · {r0(i.protein)} g protein</div></div>)}
              {e.caveat ? <p className="small mute" style={{ marginTop: 6 }}>{e.caveat}</p> : null}
            </details>}
            <EntryControls date={d} id={e.id} scale={s} />
          </section>); })}
      </div>
    </div>
  </main>);
}
