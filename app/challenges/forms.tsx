"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
const post = async (b: any) => { const r = await fetch("/api/challenges", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "That didn't save. Try again."); };
export function Buttons({ id, title, joined, canRemove, over }: { id: string; title: string; joined: boolean; canRemove: boolean; over: boolean }) {
  const router = useRouter(), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const go = async (op: string) => { setBusy(true); setErr(""); try { await post({ op, id }); router.refresh(); } catch (e: any) { setErr(e.message); } setBusy(false); };
  return (<div className="row-btns">{over ? null : <button className={"btn sm" + (joined ? "" : " go")} disabled={busy} onClick={() => go(joined ? "leave" : "join")}>{joined ? "Leave" : "Join"}</button>}
    {canRemove ? <button className="btn sm" disabled={busy} onClick={() => { if (window.confirm(`Delete "${title}" for everyone?`)) go("remove"); }}>Delete</button> : null}{err ? <span className="small warn">{err}</span> : null}</div>);
}
type Form = { title: string; kind: string; target: string; daily: string; together: boolean; start: string; end: string };
export function New({ today, first }: { today: string; first: boolean }) {
  const router = useRouter(), [f, setF] = useState<Form | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  // Ideas run for the calendar month ahead: this one early on, the next one once this one is mostly gone.
  const [y, m, d] = today.split("-").map(Number), base = new Date(Date.UTC(y, m - 1 + (d > 20 ? 1 : 0), 1)), iso = (x: Date) => x.toISOString().slice(0, 10);
  const last = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0)), start = d > 20 || d === 1 ? iso(base) : today, end = iso(last), month = base.toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
  const mk = (title: string, kind: string, target: string, together = false, daily = "8000"): Form => ({ title, kind, target, daily, together, start, end });
  const ideas = [mk(`${month} dozen`, "workouts", "12"), mk("20 days of 8,000", "days", "20"), mk("A million together", "steps", "1000000", true), mk("Ten hours", "minutes", "600")];
  const set = (p: Partial<Form>) => setF({ ...f!, ...p });
  async function save(e: React.FormEvent) { e.preventDefault(); setBusy(true); setErr(""); try { await post({ op: "add", ...f }); setF(null); router.refresh(); } catch (e: any) { setErr(e.message); } setBusy(false); }
  return (<section className="panel"><h2 className="head t-trophy">{first ? "Start the first one" : "Start another"}</h2>
    <div className="row-btns">{ideas.map((i) => <button key={i.title} className={"btn sm" + (f?.title === i.title ? " pick" : "")} onClick={() => setF(i)}>{i.title}</button>)}<button className="btn sm" onClick={() => setF(mk("", "steps", ""))}>Make your own</button></div>
    {f ? <form onSubmit={save} style={{ marginTop: 16, display: "grid", gap: 12 }}>
      <label>Name<input type="text" value={f.title} maxLength={60} onChange={(e) => set({ title: e.target.value })} /></label>
      <label>Count<select className="pick-s wide" value={f.kind} onChange={(e) => set({ kind: e.target.value })}><option value="steps">Total steps</option><option value="days">Days that hit a step goal</option><option value="workouts">Workouts</option><option value="minutes">Workout minutes</option></select></label>
      <div className="mgrid" style={{ marginTop: 0 }}><label>Goal<input type="number" inputMode="numeric" min="1" value={f.target} onChange={(e) => set({ target: e.target.value })} /></label>
        {f.kind === "days" ? <label>Steps a day<input type="number" inputMode="numeric" min="100" value={f.daily} onChange={(e) => set({ daily: e.target.value })} /></label> : null}
        <label>Starts<input type="date" className="datein" value={f.start} onChange={(e) => set({ start: e.target.value })} /></label><label>Ends<input type="date" className="datein" value={f.end} onChange={(e) => set({ end: e.target.value })} /></label></div>
      <div className="row-btns" style={{ marginTop: 0 }}><button type="button" className={"btn sm" + (f.together ? "" : " pick")} aria-pressed={!f.together} onClick={() => set({ together: false })}>Everyone on their own</button><button type="button" className={"btn sm" + (f.together ? " pick" : "")} aria-pressed={f.together} onClick={() => set({ together: true })}>One goal together</button></div>
      <div className="row-btns" style={{ marginTop: 0 }}><button className="btn go" disabled={busy}>Start it</button><button type="button" className="btn" onClick={() => setF(null)}>Cancel</button>{err ? <span className="small warn" role="alert" style={{ alignSelf: "center" }}>{err}</span> : null}</div>
    </form> : null}</section>);
}
