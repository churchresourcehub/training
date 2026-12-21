import { loadMeasures } from "@/lib/data";
import { today, pretty } from "@/lib/dates";
import { SITES } from "@/lib/types";
import { MeasureForm, Remove } from "./form";
export const dynamic = "force-dynamic";

export default async function Measure() {
  const all = await loadMeasures(); const t = today();
  return (<main className="shell">
    <div className="dayhead"><div><h1>Measurements</h1><div className="when">Tape-measure readings, in inches. You enter these by hand.</div></div><a className="btn sm" href="/">Today</a></div>
    <div className="cols">
      <div><section className="panel"><h2 className="head">Record a measurement</h2><div style={{ marginTop: 12 }}><MeasureForm today={t} /></div></section></div>
      <div><section className="panel"><h2 className="head">On record</h2>
        {all.length ? <div className="tblwrap"><table className="tbl"><thead><tr><th>Date</th>{SITES.map(([k, n]) => <th key={k}>{n}</th>)}<th></th></tr></thead>
          <tbody>{[...all].reverse().map((e) => <tr key={e.date}><td>{pretty(e.date)}, {e.date.slice(0, 4)}</td>{SITES.map(([k]) => <td key={k}>{e.v[k] ?? "–"}</td>)}<td><Remove date={e.date} /></td></tr>)}</tbody></table></div>
          : <p className="mute" style={{ marginTop: 8 }}>Nothing yet. Add your earliest reading first, then your latest.</p>}
      </section></div>
    </div>
  </main>);
}
