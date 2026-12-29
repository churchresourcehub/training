"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type Hist = { start: string; today: string; span: number; series: Record<string, [number, number][]>; workouts: [number, string, number, number][] };
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const RANGES: [string, number][] = [["3 months", 91], ["1 year", 365], ["3 years", 1096], ["All", 0]];
const GROUPS = [["Swim", "var(--swim)"], ["Ride", "var(--bike)"], ["Run", "var(--run)"], ["Gym and other", "var(--lift)"], ["Walk", "var(--walk)"]] as const;
const groupOf = (s: string) => (s === "Swim" ? 0 : s === "Bike" ? 1 : s === "Run" ? 2 : s === "Walk" ? 4 : 3);
const fmt = (v: number, d = 0) => v.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null); const [w, setW] = useState(0);
  useEffect(() => { const el = ref.current; if (!el) return; const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); setW(el.clientWidth); return () => ro.disconnect(); }, []);
  return [ref, w] as const;
}
function niceTicks(lo: number, hi: number, n = 3) {
  const raw = (hi - lo) / n, mag = Math.pow(10, Math.floor(Math.log10(raw || 1))), step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || mag * 10;
  const out: number[] = []; for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(6)); return out;
}

export default function HistoryClient({ h }: { h: Hist }) {
  const [days, setDays] = useState(0);
  const t0 = Date.parse(h.start + "T12:00:00Z");
  const dateAt = useCallback((i: number) => new Date(t0 + i * 86400000).toISOString().slice(0, 10), [t0]);
  const pretty = (i: number, year = true) => { const d = dateAt(i); return `${MON[+d.slice(5, 7) - 1]} ${+d.slice(8, 10)}${year ? `, ${d.slice(0, 4)}` : ""}`; };
  const i1 = h.span - 1, i0 = days ? Math.max(0, i1 - days + 1) : 0;
  const first = h.start; const counted = h.workouts.filter((w) => w[1] !== "Walk").length;
  const card = (k: string, title: string, unit: string, color: string, digits: number, note?: string) =>
    <LineCard key={k + days} title={title} unit={unit} color={color} digits={digits} note={note} pts={h.series[k] || []} i0={i0} i1={i1} dateAt={dateAt} pretty={pretty} />;
  return (<>
    <div className="dayhead"><div><h1>History</h1>
      <div className="when">{fmt(counted)} workouts and {fmt((h.series.weight || []).length)} weigh-ins since {MON[+first.slice(5, 7) - 1]} {first.slice(0, 4)}.</div></div></div>
    {h.span < 120 ? <section className="panel" style={{ marginBottom: 16}}>
      <h2 className="head">Your history isn't loaded yet</h2>
      <p style={{ marginTop: 6, maxWidth: 640 }}>The hub has {h.span === 1 ? "one day" : `${h.span} days`} on record, so the ranges and the calendar have nothing to move through. <a className="link" href="/setup">Open Setup and load your history file</a> to bring in the years before.</p>
    </section> : null}
    {h.span >= 120 ? <Ask /> : null}
    <div className="toolbar">
      <div className="chips" role="group" aria-label="Time range">{RANGES.map(([l, d]) => <button key={l} className={"chip" + (days === d ? " on" : "")} aria-pressed={days === d} onClick={() => setDays(d)}>{l}</button>)}</div>
      <label className="jump">Open a day<input type="date" min={h.start} max={h.today} onChange={(e) => { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) location.href = `/day/${e.target.value}`; }} /></label>
    </div>
    <div className="cols">
      <div>
        {card("weight", "Weight", "lb", "var(--swim)", 1, "Stray scale readings are left out.")}
        {card("bodyFat", "Body fat", "%", "var(--bike)", 1)}
        {card("leanMass", "Lean mass", "lb", "var(--fuel)", 1)}
        <Training h={h} i0={i0} i1={i1} dateAt={dateAt} key={"t" + days} />
        <Years h={h} dateAt={dateAt} />
      </div>
      <div>
        <Calendar h={h} dateAt={dateAt} />
        {card("restingHr", "Resting heart rate", "bpm", "var(--run)", 0)}
        {card("hrv", "Heart rate variability", "ms", "var(--rest)", 0)}
        {card("sleep", "Sleep", "h", "var(--rest)", 1, "Nights under 2 hours are treated as partial tracking and left out.")}
        {card("vo2max", "VO2 max", "", "var(--swim)", 1)}
        {card("steps", "Steps", "", "var(--bike)", 0)}
        {card("totalKcal", "Calories burned per day", "kcal", "var(--run)", 0, "Movement plus resting burn.")}
        {(h.series["x:garmin_load_acute"] || []).length ? <>
          {card("x:garmin_load_acute", "Training load, 7 days", "", "var(--run)", 0, "From Garmin.")}
          {card("x:garmin_training_readiness", "Training readiness", "", "var(--fuel)", 0, "From Garmin.")}
          {card("x:garmin_body_battery_high", "Body Battery, daily high", "", "var(--swim)", 0, "From Garmin.")}
          {card("x:garmin_stress_avg", "Stress, day average", "", "var(--rest)", 0, "From Garmin.")}
        </> : null}
      </div>
    </div>
  </>);
}

const IDEAS = ["Longest run", "Biggest training day", "Fastest 5K", "Best month ever", "Lowest weight"];
function Ask() {
  const [q, setQ] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const [res, setRes] = useState<{ question: string; answer: string[]; days: { date: string; label: string }[] } | null>(null);
  async function ask(text: string) {
    const question = text.trim(); if (question.length < 3 || busy) return;
    setQ(question); setBusy(true); setErr("");
    try { const r = await fetch("/api/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question }) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `That didn't work (${r.status}).`); setRes(j); }
    catch (e: any) { setErr(e.message || "That didn't work."); } finally { setBusy(false); }
  }
  const nice = (d: string) => `${MON[+d.slice(5, 7) - 1]} ${+d.slice(8, 10)}, ${d.slice(0, 4)}`;
  return (<section className="panel ask">
    <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="askbar" role="search">
      <label htmlFor="askq" className="sr">Ask your history a question</label>
      <input id="askq" type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask your history: longest run, biggest week, fastest 5K" maxLength={300} enterKeyHint="search" autoComplete="off" />
      <button className="btn go" disabled={busy || q.trim().length < 3}>{busy ? "Looking…" : "Ask"}</button>
    </form>
    {!res && !busy ? <div className="ideas">{IDEAS.map((i) => <button key={i} type="button" className="chip" onClick={() => ask(i)}>{i}</button>)}</div> : null}
    {err ? <p className="small warn" style={{ marginTop: 12 }} role="alert">{err}</p> : null}
    {res ? <div className="askres" aria-live="polite">
      <div className="small mute">{res.question}</div>
      {res.answer.map((p, i) => <p key={i} className={i ? "read-p" : "read-h"}>{p}</p>)}
      {res.days.length ? <div className="askdays">{res.days.map((d) => <a key={d.date} href={`/day/${d.date}`} className="askday"><b>{nice(d.date)}</b><span>{d.label}</span></a>)}</div> : null}
      <p className="small mute" style={{ marginTop: 12 }}>Answered by Claude from your workout summaries and daily numbers. Open a day to check it.</p>
    </div> : null}
  </section>);
}

type Fn = { dateAt: (i: number) => string; pretty: (i: number, year?: boolean) => string };
function LineCard({ title, unit, color, digits, pts, i0, i1, dateAt, pretty, note }: { title: string; unit: string; color: string; digits: number; pts: [number, number][]; i0: number; i1: number; note?: string } & Fn) {
  const [ref, W] = useWidth<HTMLDivElement>(); const H = 168, padT = 10, padB = 22, padL = 34;
  const [sel, setSel] = useState<number | null>(null);
  const span = i1 - i0 + 1;
  const { buckets, b, lo, hi, latest, low, high, firstV } = useMemo(() => {
    const inr = pts.filter((p) => p[0] >= i0 && p[0] <= i1);
    const b = Math.max(1, Math.round(span / 140));
    const m = new Map<number, { s: number; n: number; a: number; z: number }>();
    for (const [i, v] of inr) { const k = Math.floor((i - i0) / b); const c = m.get(k) || { s: 0, n: 0, a: i, z: i }; c.s += v; c.n++; c.z = i; m.set(k, c); }
    const buckets = [...m.entries()].sort((x, y) => x[0] - y[0]).map(([k, c]) => ({ k, v: c.s / c.n, a: c.a, z: c.z, n: c.n, x: i0 + k * b + (b - 1) / 2 }));
    const vs = buckets.map((x) => x.v); let lo = Math.min(...vs), hi = Math.max(...vs); if (!vs.length) { lo = 0; hi = 1; }
    const pad = (hi - lo) * 0.12 || Math.max(1, hi * 0.02); lo -= pad; hi += pad;
    const low = inr.reduce<[number, number] | null>((a, p) => (!a || p[1] < a[1] ? p : a), null), high = inr.reduce<[number, number] | null>((a, p) => (!a || p[1] > a[1] ? p : a), null);
    return { buckets, b, lo, hi, latest: inr[inr.length - 1] || null, low, high, firstV: inr[0] || null };
  }, [pts, i0, i1, span]);
  const icon = /Sleep|readiness/.test(title) ? "var(--i-bed)" : /Weight|fat|mass/.test(title) ? "var(--i-body)" : /Calories|load/.test(title) ? "var(--i-flame)" : /Steps/.test(title) ? "var(--i-move)" : "var(--i-heart)";
  const x = (i: number) => (span <= 1 ? W / 2 : padL + ((i - i0) / (span - 1)) * (W - padL - 4)), y = (v: number) => padT + (1 - (v - lo) / (hi - lo)) * (H - padT - padB);
  // break the line where there is a real gap in the record, so a missing year doesn't read as a straight trend
  const gap = Math.max(b * 3, 45);
  const runs: (typeof buckets)[] = []; for (const p of buckets) { const last = runs[runs.length - 1]; if (last && p.a - last[last.length - 1].z <= gap) last.push(p); else runs.push([p]); }
  const ticks = niceTicks(lo, hi, 3);
  const xt = useMemo(() => { const out: { i: number; l: string }[] = []; const long = span > 800; let prev = "";
    for (let i = i0; i <= i1; i++) { const d = dateAt(i); const key = long ? d.slice(0, 4) : d.slice(0, 7); if (key !== prev) { if (prev && d.slice(8) === "01") out.push({ i, l: long ? d.slice(0, 4) : MON[+d.slice(5, 7) - 1] }); prev = key; } }
    const max = Math.max(2, Math.floor((W || 320) / 54)); const step = Math.ceil(out.length / max); return out.filter((_, n) => n % step === 0); }, [i0, i1, W, span, dateAt]);
  const S = sel != null ? buckets[sel] : null;
  const move = (e: React.PointerEvent) => { if (!buckets.length || !W) return; const r = e.currentTarget.getBoundingClientRect(); const px = e.clientX - r.left;
    let best = 0, bd = Infinity; buckets.forEach((p, n) => { const d = Math.abs(x(p.x) - px); if (d < bd) { bd = d; best = n; } }); setSel(best); };
  const shown = S ? S.v : latest?.[1];
  const before = !buckets.length ? [...pts].reverse().find((p) => p[0] < i0) : null;
  if (!buckets.length) return (<section className="panel">
    <div className="ch-head"><div><h2 className="head t-heart" style={{ "--t": color === "var(--foam)" ? "var(--swim)" : color, "--i": icon } as React.CSSProperties}>{title}</h2><div className="small mute">Nothing in this range.{before ? <> The last reading was {fmt(before[1], digits)}{unit ? ` ${unit}` : ""} on <a className="link" href={`/day/${dateAt(before[0])}`}>{pretty(before[0])}</a>.</> : pts.length ? "" : " Nothing has ever been recorded for this."}</div></div></div>
  </section>);
  const when = S ? (S.n === 1 || b === 1 ? pretty(S.a) : `${pretty(S.a, false)} to ${pretty(S.z)}, average of ${S.n}`) : latest ? `Latest, ${pretty(latest[0])}` : "No readings in this range";
  const change = firstV && latest && firstV[0] !== latest[0] ? latest[1] - firstV[1] : null;
  return (<section className="panel">
    <div className="ch-head"><div><h2 className="head t-heart" style={{ "--t": color === "var(--foam)" ? "var(--swim)" : color, "--i": icon } as React.CSSProperties}>{title}</h2><div className="small mute">{when}{S && (S.n === 1 || b === 1) ? <> <a className="link" href={`/day/${dateAt(S.a)}`}>Open day</a></> : null}</div></div>
      <div className="bib ch-val">{shown == null ? "–" : fmt(shown, digits)}<small>{unit}</small></div></div>
    <div ref={ref} className="chart" style={{ height: H }} onPointerMove={move} onPointerDown={move} onPointerLeave={(e) => { if (e.pointerType === "mouse") setSel(null); }}>
      {W ? <svg width={W} height={H} role="img" aria-label={`${title} over time`}>
        {ticks.map((v) => <g key={v}><line x1={padL} x2={W} y1={y(v)} y2={y(v)} className="grid" /><text x={0} y={y(v) + 4} className="tick">{fmt(v, v % 1 ? 1 : 0)}</text></g>)}
        {xt.map((tk) => <text key={tk.i} x={Math.min(W - 14, Math.max(padL + 10, x(tk.i)))} y={H - 5} className="tick" textAnchor="middle">{tk.l}</text>)}
        {runs.map((r, n) => r.length > 1 ? <path key={n} d={r.map((p, k) => `${k ? "L" : "M"}${x(p.x).toFixed(1)},${y(p.v).toFixed(1)}`).join("")} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          : <circle key={n} cx={x(r[0].x)} cy={y(r[0].v)} r={2.5} fill={color} />)}
        {S ? <g><line x1={x(S.x)} x2={x(S.x)} y1={padT} y2={H - padB} className="cross" /><circle cx={x(S.x)} cy={y(S.v)} r={5} fill={color} stroke="var(--surface)" strokeWidth={2} /></g> : null}
      </svg> : null}
    </div>
    {low && high && latest ? <div className="ch-foot">
      <span>Low <b>{fmt(low[1], digits)}</b> {pretty(low[0])}</span><span>High <b>{fmt(high[1], digits)}</b> {pretty(high[0])}</span>
      {change != null ? <span>Change <b>{change > 0 ? "+" : ""}{fmt(change, digits)}</b></span> : null}{note ? <span>{note}</span> : null}</div> : null}
  </section>);
}

function Training({ h, i0, i1, dateAt }: { h: Hist; i0: number; i1: number; dateAt: (i: number) => string }) {
  const [walks, setWalks] = useState(false); const [sel, setSel] = useState<number | null>(null);
  const span = i1 - i0 + 1; const mode = span <= 100 ? "week" : span <= 1200 ? "month" : "quarter";
  const bins = useMemo(() => {
    const keyOf = (i: number) => { const d = dateAt(i); if (mode === "month") return d.slice(0, 7); if (mode === "quarter") return `${d.slice(0, 4)} Q${Math.floor((+d.slice(5, 7) - 1) / 3) + 1}`;
      const dow = (new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7; return dateAt(i - dow); };
    const label = (k: string) => mode === "month" ? `${MON[+k.slice(5, 7) - 1]} ${k.slice(0, 4)}` : mode === "quarter" ? k.replace(" Q", ", quarter ") : `Week of ${MON[+k.slice(5, 7) - 1]} ${+k.slice(8, 10)}`;
    const order: string[] = []; const m = new Map<string, number[]>();
    for (let i = i0; i <= i1; i++) { const k = keyOf(i); if (!m.has(k)) { m.set(k, [0, 0, 0, 0, 0]); order.push(k); } }
    for (const [i, s, min] of h.workouts) { if (i < i0 || i > i1) continue; m.get(keyOf(i))![groupOf(s)] += min / 60; }
    return order.map((k) => ({ k, label: label(k), v: m.get(k)! }));
  }, [h, i0, i1, mode, dateAt]);
  const tot = (v: number[]) => v.reduce((a, x, g) => a + (g === 4 && !walks ? 0 : x), 0);
  const max = Math.max(1, ...bins.map((b) => tot(b.v)));
  const S = sel != null ? bins[sel] : null; const sum = bins.reduce((a, b) => a.map((x, g) => x + b.v[g]), [0, 0, 0, 0, 0]);
  const show = S ? S.v : sum;
  // one handler on the whole strip, so dragging a finger across the bars scrubs through them
  const scrub = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); setSel(Math.max(0, Math.min(bins.length - 1, Math.floor(((e.clientX - r.left) / r.width) * bins.length)))); };
  return (<section className="panel">
    <div className="ch-head"><div><h2 className="head t-move">Training hours</h2><div className="small mute">{S ? S.label : `By ${mode}, whole range`}</div></div>
      <div className="bib ch-val">{fmt(tot(show), 1)}<small>h</small></div></div>
    <div className="bars hist" onPointerMove={scrub} onPointerDown={scrub} onPointerLeave={(e) => { if (e.pointerType === "mouse") setSel(null); }}>
      {bins.map((b, n) => <div key={b.k} className={"col" + (sel === n ? " on" : "")}>
        {[4, 3, 2, 1, 0].filter((g) => b.v[g] > 0 && (g !== 4 || walks)).map((g) => <span key={g} className="seg" style={{ height: `${(b.v[g] / max) * 100}%`, background: GROUPS[g][1] }} />)}</div>)}
    </div>
    <div className="axis"><span>{bins[0]?.label}</span><span>{bins[bins.length - 1]?.label}</span></div>
    <div className="legend vals">{GROUPS.map(([name, c], g) => g === 4 && !walks ? null : <span key={name}><i style={{ background: c }} />{name} <b>{fmt(show[g], 1)} h</b></span>)}</div>
    <label className="check"><input type="checkbox" checked={walks} onChange={(e) => setWalks(e.target.checked)} /> Count walks and hikes</label>
  </section>);
}

function Years({ h, dateAt }: { h: Hist; dateAt: (i: number) => string }) {
  const rows = useMemo(() => { const m = new Map<string, { n: number; hrs: number; swim: number; ride: number; run: number }>();
    for (const [i, s, min, dist] of h.workouts) { if (s === "Walk") continue; const y = dateAt(i).slice(0, 4); const r = m.get(y) || { n: 0, hrs: 0, swim: 0, ride: 0, run: 0 };
      r.n++; r.hrs += min / 60; if (s === "Swim") r.swim += dist; if (s === "Bike") r.ride += dist; if (s === "Run") r.run += dist; m.set(y, r); }
    return [...m.entries()].sort((a, b) => b[0].localeCompare(a[0])); }, [h, dateAt]);
  if (!rows.length) return null;
  return (<section className="panel"><h2 className="head t-chart">Year by year</h2>
    <div className="tblwrap"><table className="tbl"><thead><tr><th>Year</th><th>Workouts</th><th>Hours</th><th>Swim, yd</th><th>Ride, mi</th><th>Run, mi</th></tr></thead>
      <tbody>{rows.map(([y, r]) => <tr key={y}><td>{y}</td><td>{fmt(r.n)}</td><td>{fmt(r.hrs)}</td><td>{r.swim ? fmt(r.swim) : "–"}</td><td>{r.ride ? fmt(r.ride) : "–"}</td><td>{r.run ? fmt(r.run) : "–"}</td></tr>)}</tbody></table></div>
    <p className="small mute" style={{ marginTop: 10 }}>Walks and hikes are left out. Distances only count workouts that recorded one.</p>
  </section>);
}

function Calendar({ h, dateAt }: { h: Hist; dateAt: (i: number) => string }) {
  const lastW = h.workouts.length ? dateAt(h.workouts[h.workouts.length - 1][0]) : h.today;
  const [ym, setYm] = useState(lastW.slice(0, 7));
  const byDay = useMemo(() => { const m = new Map<string, number[]>(); for (const [i, s] of h.workouts) { const d = dateAt(i); const a = m.get(d) || []; const g = groupOf(s); if (!a.includes(g)) a.push(g); m.set(d, a); } return m; }, [h, dateAt]);
  const weighed = useMemo(() => new Set((h.series.weight || []).map((p) => dateAt(p[0]))), [h, dateAt]);
  const y = +ym.slice(0, 4), mo = +ym.slice(5, 7);
  const firstDow = (new Date(Date.UTC(y, mo - 1, 1)).getUTCDay() + 6) % 7, n = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const step = (k: number) => { const d = new Date(Date.UTC(y, mo - 1 + k, 1)); const v = d.toISOString().slice(0, 7); if (v >= h.start.slice(0, 7) && v <= h.today.slice(0, 7)) setYm(v); };
  const lo = h.start.slice(0, 7), hi = h.today.slice(0, 7);
  const inRange = (yy: number, mm: number) => { const v = `${yy}-${String(mm).padStart(2, "0")}`; return v >= lo && v <= hi; };
  const years = Array.from({ length: +h.today.slice(0, 4) - +h.start.slice(0, 4) + 1 }, (_, k) => +h.today.slice(0, 4) - k);
  const pick = (yy: number, mm: number) => { let v = `${yy}-${String(mm).padStart(2, "0")}`; if (v < h.start.slice(0, 7)) v = h.start.slice(0, 7); if (v > h.today.slice(0, 7)) v = h.today.slice(0, 7); setYm(v); };
  return (<section className="panel">
    <div className="ch-head"><h2 className="head t-flag">Open a day</h2>
      <div className="calnav"><button className="btn sm" onClick={() => step(-1)} aria-label="Previous month" disabled={ym <= lo}>‹</button>
        <select aria-label="Month" value={mo} onChange={(e) => pick(y, +e.target.value)}>{MON.map((m, k) => <option key={m} value={k + 1} disabled={inRange(y, k + 1) === false}>{m}</option>)}</select>
        <select aria-label="Year" value={y} onChange={(e) => pick(+e.target.value, mo)}>{years.map((v) => <option key={v} value={v}>{v}</option>)}</select>
        <button className="btn sm" onClick={() => step(1)} aria-label="Next month" disabled={ym >= hi}>›</button></div></div>
    <div className="cal">{["M", "T", "W", "T", "F", "S", "S"].map((d, k) => <span key={k} className="dow">{d}</span>)}
      {Array.from({ length: firstDow }, (_, k) => <span key={"p" + k} />)}
      {Array.from({ length: n }, (_, k) => { const d = `${ym}-${String(k + 1).padStart(2, "0")}`; const off = d > h.today || d < h.start; const marks = byDay.get(d) || [];
        const inner = <><span className="dn">{k + 1}</span><span className="dm">{marks.sort().slice(0, 4).map((g) => <i key={g} style={{ background: GROUPS[g][1] }} />)}{weighed.has(d) ? <i className="wt" /> : null}</span></>;
        return off ? <span key={d} className="cd off">{inner}</span> : <a key={d} href={`/day/${d}`} className={"cd" + (d === h.today ? " today" : "")} aria-label={`Open ${MON[mo - 1]} ${k + 1}, ${y}`}>{inner}</a>; })}
    </div>
    <div className="legend">{GROUPS.map(([name, c]) => <span key={name}><i style={{ background: c }} />{name}</span>)}<span><i className="wt" style={{ display: "inline-block" }} />Weighed in</span></div>
    {h.span < 120 ? <p className="small" style={{ marginTop: 12 }}>The record only goes back to {MON[+h.start.slice(5, 7) - 1]} {+h.start.slice(8, 10)}, {h.start.slice(0, 4)}, so earlier months can't be opened yet. <a className="link" href="/setup">Load your history on Setup</a> to go back years.</p> : null}
  </section>);
}
