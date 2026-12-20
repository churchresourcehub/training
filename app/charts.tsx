// Small server-rendered SVG charts. No client JS.
type P = { values: (number | null)[]; labels?: string[]; height?: number; target?: number; unit?: string };
export function Line({ values, labels = [], height = 120, target, unit = "" }: P) {
  const W = 320, H = height, pad = 22;
  const pts = values.map((v, i) => ({ v, i })).filter((p) => p.v != null) as { v: number; i: number }[];
  if (pts.length < 2) return <div className="sub">Not enough data yet.</div>;
  const all = pts.map((p) => p.v).concat(target ? [target] : []);
  let lo = Math.min(...all), hi = Math.max(...all); if (hi - lo < 1) { hi += 1; lo -= 1; }
  const x = (i: number) => pad + (i / (values.length - 1)) * (W - pad * 2);
  const y = (v: number) => H - pad - ((v - lo) / (hi - lo)) * (H - pad * 2);
  const d = pts.map((p, k) => `${k ? "L" : "M"}${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1];
  return (<svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img">
    {target ? <line x1={pad} x2={W - pad} y1={y(target)} y2={y(target)} stroke="var(--warn)" strokeDasharray="3 3" /> : null}
    <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2" />
    <circle cx={x(last.i)} cy={y(last.v)} r="3" fill="var(--accent)" />
    <text x={x(last.i)} y={y(last.v) - 6} textAnchor="end">{Math.round(last.v * 10) / 10}{unit}</text>
    <text x={pad} y={H - 6}>{labels[0]}</text><text x={W - pad} y={H - 6} textAnchor="end">{labels[labels.length - 1]}</text>
    <text x={2} y={y(hi) + 3}>{Math.round(hi)}</text><text x={2} y={y(lo) + 3}>{Math.round(lo)}</text>
  </svg>);
}
export function Bars({ values, values2, labels = [], height = 120, target }: P & { values2?: (number | null)[] }) {
  const W = 320, H = height, pad = 22;
  const all = [...values, ...(values2 || []), target || 0].map((v) => v || 0);
  const hi = Math.max(1, ...all);
  const n = values.length, bw = (W - pad * 2) / n;
  const y = (v: number) => H - pad - (v / hi) * (H - pad * 2);
  return (<svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img">
    {values.map((v, i) => <rect key={i} x={pad + i * bw + 1} y={y(v || 0)} width={values2 ? bw / 2 - 1 : bw - 2} height={H - pad - y(v || 0)} fill="var(--bar)" rx="1.5" />)}
    {values2?.map((v, i) => <rect key={"b" + i} x={pad + i * bw + bw / 2} y={y(v || 0)} width={bw / 2 - 1} height={H - pad - y(v || 0)} fill="var(--bar2)" rx="1.5" />)}
    {target ? <line x1={pad} x2={W - pad} y1={y(target)} y2={y(target)} stroke="var(--warn)" strokeDasharray="3 3" /> : null}
    <text x={pad} y={H - 6}>{labels[0]}</text><text x={W - pad} y={H - 6} textAnchor="end">{labels[labels.length - 1]}</text>
    <text x={2} y={y(hi) + 3}>{Math.round(hi)}</text>
  </svg>);
}
