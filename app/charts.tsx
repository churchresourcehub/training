// Server-rendered charts. No client JS.
export function Spark({ values, color = "var(--foam)" }: { values: (number | null)[]; color?: string }) {
  const pts = values.map((v, i) => ({ v, i })).filter((p) => p.v != null) as { v: number; i: number }[];
  if (pts.length < 2) return <svg viewBox="0 0 100 30" preserveAspectRatio="none"><line x1="0" x2="100" y1="15" y2="15" stroke="var(--line)" strokeWidth="2" strokeDasharray="2 5" vectorEffect="non-scaling-stroke" /></svg>;
  let lo = Math.min(...pts.map((p) => p.v)), hi = Math.max(...pts.map((p) => p.v)); if (hi - lo < 1e-6) { hi += 1; lo -= 1; }
  const x = (i: number) => (i / (values.length - 1)) * 100, y = (v: number) => 27 - ((v - lo) / (hi - lo)) * 24;
  const d = pts.map((p, k) => `${k ? "L" : "M"}${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  return <svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path d={d} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>;
}
// A ring open at the bottom. Without a range it fills in quarters toward a goal; with one, a dot marks where today sits inside it.
const R = 50, A0 = 135, SWEEP = 270;
const pt = (deg: number) => { const a = (deg * Math.PI) / 180; return `${(60 + R * Math.cos(a)).toFixed(2)} ${(60 + R * Math.sin(a)).toFixed(2)}`; };
const arc = (from: number, to: number) => { const a = A0 + from * SWEEP, b = A0 + to * SWEEP; return `M${pt(a)}A${R} ${R} 0 ${b - a > 180 ? 1 : 0} 1 ${pt(b)}`; };
export function Gauge({ frac, color, big, small, zones }: { frac: number | null; color: string; big: string; small?: string; zones?: string[] }) {
  const n = zones?.length || 4, gap = 0.026, p = frac == null ? 0 : Math.max(0, Math.min(1, frac));
  return (<div className="gauge"><svg viewBox="4 4 112 100" aria-hidden="true">
    {Array.from({ length: n }, (_, i) => { const a = i / n + (i ? gap : 0), b = (i + 1) / n - (i < n - 1 ? gap : 0), cap = "round" as const, end = Math.min(b, p);
      return <g key={i} fill="none" strokeWidth="7" strokeLinecap={cap}><path d={arc(a, b)} stroke={zones ? zones[i] : "var(--raised)"} />{!zones && end > a ? <path d={arc(a, Math.max(end, a + 0.004))} stroke={color} /> : null}</g>; })}
    {zones && frac != null ? <circle cx={pt(A0 + p * SWEEP).split(" ")[0]} cy={pt(A0 + p * SWEEP).split(" ")[1]} r="6.5" fill="var(--foam)" stroke="var(--surface)" strokeWidth="3" /> : null}
  </svg><div className="mid"><b className="bib">{big}</b>{small ? <small>{small}</small> : null}</div></div>);
}
export function Glance({ icon, title, foot, sub, href, ...g }: { icon: string; title: string; foot?: string; sub?: string; href: string } & Parameters<typeof Gauge>[0]) {
  return (<a className="gcard" href={href}><h2 className={`head t-${icon}`} style={{ "--t": g.color } as React.CSSProperties}>{title}</h2><Gauge {...g} />{foot ? <div className="foot">{foot}{sub ? <small>{sub}</small> : null}</div> : null}</a>);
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
