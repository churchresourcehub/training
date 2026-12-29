"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
const KINDS = ["Walk", "Run", "Ride", "Swim", "Strength", "HIIT", "Yoga", "Other workout"];
export function Enter({ today, date }: { today: string; date: string }) {
  const router = useRouter(), blank = { steps: "", weight: "", sleep: "", min: "", distance: "" };
  const [d, setD] = useState(date), [v, setV] = useState(blank), [kind, setKind] = useState("Walk"), [busy, setBusy] = useState(false), [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);
  const F = (k: keyof typeof blank, label: string, step = "1") => <label>{label}<input type="number" inputMode="decimal" min="0" step={step} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></label>;
  async function save(e: React.FormEvent) { e.preventDefault(); setBusy(true); setMsg(null);
    const r = await fetch("/api/hand", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ date: d, ...v, workout: kind }) }), j = await r.json().catch(() => ({}));
    setBusy(false); if (!r.ok) { setMsg({ t: j.error || "That didn't save. Try again.", bad: true }); return; } setMsg({ t: "Saved." }); setV(blank); router.refresh(); }
  return (<form onSubmit={save}>
    <section className="panel"><label>Day<input type="date" className="datein" value={d} max={today} onChange={(e) => setD(e.target.value)} /></label>
      <div className="mgrid">{F("steps", "Steps")}{F("weight", "Weight, lb", "0.1")}{F("sleep", "Sleep, hours", "0.1")}</div></section>
    <section className="panel"><h2 className="head">A workout</h2>
      <div className="row-btns">{KINDS.map((k) => <button type="button" key={k} className={"btn sm" + (kind === k ? " pick" : "")} aria-pressed={kind === k} onClick={() => setKind(k)}>{k}</button>)}</div>
      <div className="mgrid">{F("min", "Minutes")}{["Walk", "Run", "Ride", "Swim"].includes(kind) ? F("distance", kind === "Swim" ? "Yards" : "Miles", "0.01") : null}</div>
      <div className="row-btns"><button className="btn go" disabled={busy}>{busy ? "Saving…" : "Save"}</button><a className="btn" href={`/day/${d}`}>See the day</a></div>
      {msg ? <p className={"small" + (msg.bad ? " warn" : "")} style={{ marginTop: 10 }} role="status">{msg.t}</p> : null}</section>
  </form>);
}
export function RemoveWorkout({ date, id }: { date: string; id: string }) {
  const router = useRouter(), [busy, setBusy] = useState(false);
  return <div className="row-btns" style={{ marginTop: 8 }}><button className="btn sm" disabled={busy} onClick={async () => { setBusy(true); await fetch("/api/hand", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ date, id }) }); setBusy(false); router.refresh(); }}>Remove</button></div>;
}
