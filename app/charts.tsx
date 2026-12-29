// Server-rendered charts. No client JS.
export function Spark({ values, color = "var(--foam)" }: { values: (number | null)[]; color?: string }) {
  const pts = values.map((v, i) => ({ v, i })).filter((p) => p.v != null) as { v: number; i: number }[];
  if (pts.length < 2) return <svg viewBox="0 0 100 30" preserveAspectRatio="none"><line x1="0" x2="100" y1="15" y2="15" stroke="var(--line)" strokeWidth="2" strokeDasharray="2 5" vectorEffect="non-scaling-stroke" /></svg>;
  let lo = Math.min(...pts.map((p) => p.v)), hi = Math.max(...pts.map((p) => p.v)); if (hi - lo < 1e-6) { hi += 1; lo -= 1; }
  const x = (i: number) => (i / (values.length - 1)) * 100, y = (v: number) => 27 - ((v - lo) / (hi - lo)) * 24;
  const d = pts.map((p, k) => `${k ? "L" : "M"}${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  return <svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path d={d} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>;
}
// One line of the day's list: a number, a straight bar toward its goal, and a note. With "at" set, a marker shows where the number sits in its usual range.
export function Line({ name, big, unit, note, href, frac, at, color }: { name: string; big: string; unit?: string; note?: string; href: string; frac?: number | null; at?: number | null; color: string }) {
  const p = (v: number) => `${Math.max(0, Math.min(1, v)) * 100}%`;
  return (<a className="led" href={href}><span className="k">{name}</span><span className="v bib">{big}{unit ? <small>{unit}</small> : null}</span>
    <span className="bar" aria-hidden="true">{at != null ? <u style={{ left: p(at), background: color }} /> : frac ? <i style={{ width: p(frac), background: color }} /> : null}</span>{note ? <span className="f">{note}</span> : null}</a>);
}
type Seg = { v: number; color: string };
export function StackBars({ cols, ghost, labels }: { cols: Seg[][]; ghost?: number[]; labels: [string, string] }) {
  const max = Math.max(1, ...cols.map((c) => c.reduce((a, s) => a + s.v, 0)), ...(ghost || []));
  return (<><div className="bars">
    {cols.map((c, i) => <div className="col" key={i}>
      {ghost ? <span className="ghost" style={{ height: `${(ghost[i] / max) * 100}%` }} /> : null}
      {c.filter((s) => s.v > 0).map((s, k) => <span key={k} className="seg" style={{ height: `${(s.v / max) * 100}%`, background: s.color, position: "relative" }} />)}
    </div>)}
  </div><div className="axis"><span>{labels[0]}</span><span>{labels[1]}</span></div></>);
}
export function FuelBars({ eaten, burned, target, labels }: { eaten: (number | null)[]; burned: (number | null)[]; target: number; labels: [string, string] }) {
  const max = Math.max(target * 1.15, ...eaten.map((v) => v || 0), ...burned.map((v) => v || 0));
  return (<><div className="bars">
    <span className="target" style={{ bottom: `${(target / max) * 100}%` }} />
    {eaten.map((v, i) => <div className="col" key={i}>
      {v ? <span className="seg" style={{ height: `${(v / max) * 100}%`, background: v > target * 1.08 ? "var(--run)" : "var(--fuel)" }} /> : null}
      {burned[i] ? <span className="tick" style={{ bottom: `${(burned[i]! / max) * 100}%` }} /> : null}
    </div>)}
  </div><div className="axis"><span>{labels[0]}</span><span>{labels[1]}</span></div></>);
}
