import { readJson } from "@/lib/store";
import { today, addDays, pretty, weekday } from "@/lib/dates";
import type { FoodDoc } from "@/lib/types";
import { sumTotals } from "@/lib/types";
import Capture, { EntryControls } from "./capture";
export const dynamic = "force-dynamic";
export default async function Log({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const sp = await searchParams;
  const t = today();
  const d = sp.d && /^\d{4}-\d{2}-\d{2}$/.test(sp.d) ? sp.d : t;
  const doc = (await readJson<FoodDoc>(`food/${d}.json`).catch(() => ({ data: null }))).data;
  const entries = doc?.entries || [];
  const tot = sumTotals(entries);
  return (<main className="wrap">
    <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
      <a href={`/log?d=${addDays(d, -1)}`}>‹</a><h1>{d === t ? "Today" : `${weekday(d)}, ${pretty(d)}`}</h1>{d < t ? <a href={`/log?d=${addDays(d, 1)}`}>›</a> : null}
    </div>
    <div className="sub">{Math.round(tot.kcal)} kcal · {Math.round(tot.protein)} g protein · {Math.round(tot.carbs)} g carbs · {Math.round(tot.fat)} g fat</div>
    <Capture date={d} />
    <div className="grid" style={{ marginTop: 14 }}>
      {entries.slice().reverse().map((e) => (
        <section className="card" key={e.id}>
          <div style={{ display: "flex", gap: 12 }}>
            {e.photo ? <img src={`/api/photo/${e.id}`} alt="" width={84} height={84} style={{ objectFit: "cover", borderRadius: 8, flex: "none" }} /> : null}
            <div style={{ flex: 1 }}>
              <h2 style={{ margin: 0 }}>{e.title}</h2>
              <div className="sub">{e.time}{e.note ? ` · "${e.note}"` : ""}{e.confidence ? ` · ${e.confidence} confidence` : ""}</div>
              <div style={{ marginTop: 4 }}><b>{Math.round(e.totals.kcal * (e.scale ?? 1))}</b> kcal · <b>{Math.round(e.totals.protein * (e.scale ?? 1))}</b> g P · {Math.round(e.totals.carbs * (e.scale ?? 1))} C · {Math.round(e.totals.fat * (e.scale ?? 1))} F{(e.scale ?? 1) !== 1 ? ` (×${e.scale})` : ""}</div>
            </div>
          </div>
          <details style={{ marginTop: 8 }}><summary className="sub">Items{e.caveat ? " and caveat" : ""}</summary>
            {e.items.map((i, k) => <div className="row" key={k}><span className="t">{i.name} <span className="sub">{i.portion}</span></span><span className="sub">{Math.round(i.kcal)} kcal · {Math.round(i.protein)} g P</span></div>)}
            {e.caveat ? <p className="sub">{e.caveat}</p> : null}
          </details>
          <EntryControls date={d} id={e.id} scale={e.scale ?? 1} />
        </section>))}
    </div>
  </main>);
}
