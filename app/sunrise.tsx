import type { Goal, Sun } from "@/lib/sun";
// the app's picture of a day: a sun that climbs above the hills as goals are met. The scene shows height only. The numbers are in the straight bars below it.
const SKY = [["#232a5c", "#5b4b8a"], ["#3f4a96", "#e08a7b"], ["#5f7fd0", "#ffc27a"], ["#4f9be0", "#ffe2a0"]];
let n = 0;
export function Scene({ frac, full, small, label }: { frac: number; full: boolean; small?: boolean; label: string }) {
  const s = SKY[full ? 3 : frac >= 0.6 ? 2 : frac >= 0.2 ? 1 : 0], y = 122 - Math.max(0, Math.min(1, frac)) * 74, id = `sky${n++ % 100000}`;
  return (<svg className={"scene" + (small ? " sm" : "")} viewBox={small ? "110 0 140 100" : "0 0 360 130"} preserveAspectRatio="xMidYMid slice" role="img" aria-label={label}>
    <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor={s[0]} /><stop offset="1" stopColor={s[1]} /></linearGradient></defs>
    <rect width="360" height="130" fill={`url(#${id})`} />
    {full ? <g stroke="#fff3cf" strokeWidth="4" strokeLinecap="round">{[-64, -32, 0, 32, 64].map((a) => <line key={a} x1="180" x2="180" y1={y - 34} y2={y - 44} transform={`rotate(${a} 180 ${y})`} />)}</g> : null}
    <circle cx="180" cy={y} r="25" fill={full ? "#fff3cf" : "#ffc04d"} />
    <path d="M0 98C60 82 110 88 170 96S290 104 360 84V130H0z" fill="#2c3572" /><path d="M0 112C80 100 150 112 220 110S320 100 360 104V130H0z" fill="#1b2150" /></svg>);
}
const f = (v: number) => Math.round(v).toLocaleString("en-US");
export function GoalBars({ goals, hidden = [] }: { goals: Goal[]; hidden?: string[] }) {
  return (<div className="goals">{goals.map((g) => <div key={g.key} className="goal"><div><span>{g.name}</span><span><b className="bib">{f(g.have)}</b> of {f(g.need)}{g.done ? " · done" : ""}</span></div><span className="track"><i style={{ width: `${g.frac * 100}%`, background: g.color }} /></span></div>)}
    {hidden.map((h) => <div key={h} className="goal"><div><span>{h}</span><span className="mute">not sharing</span></div></div>)}</div>);
}
export function sunWords(s: Sun) { const d = s.goals.filter((g) => g.done).length; return s.full ? "Full sun" : !s.goals.length ? "Not sharing goals" : `${d} of ${s.goals.length}${s.hidden.length ? " shared" : ""} goal${s.goals.length === 1 ? "" : "s"} met`; }
