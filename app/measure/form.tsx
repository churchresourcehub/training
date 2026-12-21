"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { SITES } from "@/lib/types";

export function MeasureForm({ today }: { today: string }) {
  const router = useRouter();
  const [date, setDate] = useState(today), [v, setV] = useState<Record<string, string>>({}), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg("");
    const r = await fetch("/api/measure", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ date, values: v }) });
    const j = await r.json().catch(() => ({})); setBusy(false);
    if (!r.ok) { setMsg(j.error || "That didn't save."); return; }
    setMsg("Saved."); setV({}); router.refresh();
  }
  return (<form onSubmit={save}>
    <label style={{ maxWidth: 220 }}>Date measured<input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} className="datein" /></label>
    <div className="mgrid">{SITES.map(([k, name]) => <label key={k}>{name}, in<input type="number" inputMode="decimal" step="0.05" min="3" max="90" value={v[k] || ""} onChange={(e) => setV({ ...v, [k]: e.target.value })} placeholder="–" /></label>)}</div>
    <div className="row-btns" style={{ alignItems: "center" }}><button className="btn go" disabled={busy}>{busy ? "Saving…" : "Save measurements"}</button>{msg ? <span className="small" role="status">{msg}</span> : null}</div>
    <p className="small mute" style={{ marginTop: 10 }}>Leave any blank that you didn't measure. Saving a date you've already entered replaces that day.</p>
  </form>);
}
export function Remove({ date }: { date: string }) {
  const router = useRouter();
  return <button className="btn sm" onClick={async () => { await fetch("/api/measure", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ date }) }); router.refresh(); }} aria-label={`Remove the entry for ${date}`}>Remove</button>;
}
