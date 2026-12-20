"use client";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";

async function shrink(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const max = 1280, s = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.82);
  } finally { URL.revokeObjectURL(url); }
}

export default function Capture({ date }: { date: string }) {
  const [img, setImg] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return;
    setErr(""); try { setImg(await shrink(f)); } catch { setErr("Couldn't read that photo."); }
  }
  async function send() {
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/food", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ image: img, note, date }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error || "Failed");
      setImg(null); setNote(""); if (fileRef.current) fileRef.current.value = ""; router.refresh();
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  return (<section className="card" style={{ marginTop: 12 }}>
    <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={pick} style={{ display: "none" }} id="cam" />
    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
      <label htmlFor="cam" className="btn primary">{img ? "Retake" : "Take photo"}</label>
      {img ? <img src={img} alt="" height={56} style={{ borderRadius: 8 }} /> : <span className="sub">or just describe it below</span>}
    </div>
    <textarea rows={2} placeholder='Optional note: "two servings", "ate half", "chick-fil-a 12ct nuggets"' value={note} onChange={(e) => setNote(e.target.value)} style={{ marginTop: 10 }} />
    <div style={{ display: "flex", gap: 10, marginTop: 10, alignItems: "center" }}>
      <button className="btn primary" disabled={busy || (!img && !note.trim())} onClick={send}>{busy ? "Estimating…" : "Log it"}</button>
      {err ? <span style={{ color: "var(--warn)" }}>{err}</span> : null}
    </div>
  </section>);
}

export function EntryControls({ date, id, scale }: { date: string; id: string; scale: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function call(method: string, body: any) { setBusy(true); await fetch("/api/food", { method, headers: { "content-type": "application/json" }, body: JSON.stringify({ date, id, ...body }) }); setBusy(false); router.refresh(); }
  return (<div className="chips">
    {[0.5, 1, 1.5, 2].map((s) => <button key={s} className={"btn" + (s === scale ? " primary" : "")} disabled={busy} onClick={() => call("PATCH", { scale: s })}>×{s}</button>)}
    <button className="btn" disabled={busy} onClick={() => { if (window.confirm("Delete this entry?")) call("DELETE", {}); }}>Delete</button>
  </div>);
}
