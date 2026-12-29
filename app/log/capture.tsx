"use client";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Camera } from "../icons";
import { shrink } from "@/lib/shrink";

export default function Capture({ date }: { date: string }) {
  const [img, setImg] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const libRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return;
    setErr(""); try { setImg(await shrink(f)); } catch { setErr("That photo couldn't be read. Try another one."); }
  }
  async function send() {
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/food", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ image: img, note, date }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error || "The estimate failed. Try again.");
      setImg(null); setNote(""); if (fileRef.current) fileRef.current.value = ""; if (libRef.current) libRef.current.value = ""; router.refresh();
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  return (<section className="panel">
    <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={pick} style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} id="cam" />
    <input ref={libRef} type="file" accept="image/*" onChange={pick} style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} id="lib" />
    <div className="shoot">
      <label htmlFor="cam" className="cam" aria-label={img ? "Retake photo" : "Take a photo of your food"}>{img ? <img src={img} alt="" /> : <Camera />}</label>
      <div><h2 className="head">{img ? "Got it. Add a note if it helps." : "Log a meal"}</h2><p className="small mute">{img ? "Tap the photo to retake it." : "Take a photo, pick one you already took, or just describe it."}</p>
        <label htmlFor="lib" className="btn sm" style={{ marginTop: 10, display: "inline-flex", cursor: "pointer" }}>{img ? "Choose a different photo" : "Choose from photos"}</label></div>
    </div>
    <textarea rows={2} placeholder='Note, if it helps: "ate half", "two servings", "12 count nuggets"' value={note} onChange={(e) => setNote(e.target.value)} style={{ marginTop: 14 }} />
    <div className="row-btns">
      <button className="btn go" disabled={busy || (!img && !note.trim())} onClick={send}>{busy ? "Estimating…" : "Log meal"}</button>
      {err ? <span className="warn small" style={{ alignSelf: "center" }}>{err}</span> : null}
    </div>
  </section>);
}

export function EntryControls({ date, id, scale }: { date: string; id: string; scale: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function call(method: string, body: any) { setBusy(true); await fetch("/api/food", { method, headers: { "content-type": "application/json" }, body: JSON.stringify({ date, id, ...body }) }); setBusy(false); router.refresh(); }
  return (<div className="row-btns">
    {[0.5, 1, 1.5, 2].map((s) => <button key={s} className={"btn sm" + (s === scale ? " pick" : "")} disabled={busy} aria-pressed={s === scale} onClick={() => call("PATCH", { scale: s })}>×{s === 0.5 ? "½" : s === 1.5 ? "1½" : s}</button>)}
    <button className="btn sm" disabled={busy} onClick={() => { if (window.confirm("Delete this meal?")) call("DELETE", {}); }}>Delete meal</button>
  </div>);
}

export function ByHand({ date }: { date: string }) {
  const blank = { title: "", kcal: "", protein: "", carbs: "", fat: "" }, [v, setV] = useState(blank), [busy, setBusy] = useState(false), [err, setErr] = useState(""), router = useRouter();
  async function save(e: React.FormEvent) { e.preventDefault(); setBusy(true); setErr("");
    try { const r = await fetch("/api/food", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ hand: v, date }) }), j = await r.json(); if (!r.ok) throw new Error(j.error); setV(blank); router.refresh(); } catch (e: any) { setErr(e.message || "That didn't save. Try again."); } setBusy(false); }
  return (<details className="panel"><summary className="head">Type a meal in</summary><form onSubmit={save} style={{ display: "grid", gap: 12, marginTop: 14 }}>
    <label>What was it?<input type="text" maxLength={80} value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} /></label>
    <div className="mgrid" style={{ marginTop: 0 }}>{([["kcal", "Calories"], ["protein", "Protein, g"], ["carbs", "Carbs, g"], ["fat", "Fat, g"]] as const).map(([k, l]) => <label key={k}>{l}<input type="number" inputMode="numeric" min="0" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></label>)}</div>
    <div><button className="btn go" disabled={busy || !v.title.trim()}>Save meal</button>{err ? <span className="small warn" role="alert" style={{ marginLeft: 10 }}>{err}</span> : null}</div></form></details>);
}
