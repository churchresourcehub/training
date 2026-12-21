"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { KEEP } from "@/lib/health";

// Reads a Health Auto Export JSON file in the browser, keeps only what the hub uses, and sends it in small pieces.
export default function Upload() {
  const router = useRouter();
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  async function post(data: any) {
    const r = await fetch("/api/import", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ data }) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error || "Upload failed."); return j as { days: number; points: number };
  }
  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return;
    setBusy(true); setMsg("Reading the file…");
    try {
      if (f.size > 200e6) throw new Error("That file is too big to read here. In the app, export a shorter range, such as the last 30 days.");
      const root = JSON.parse(await f.text()); const d = root.data ?? root;
      const cut = new Date(Date.now() - 120 * 86400000).toISOString().slice(0, 10);
      const metrics = (d.metrics || []).filter((m: any) => KEEP[m.name]).map((m: any) => ({ name: m.name, units: m.units, data: (m.data || []).filter((p: any) => String(p.date || "").slice(0, 10) >= cut) })).filter((m: any) => m.data.length);
      const workouts = (d.workouts || []).filter((w: any) => String(w.start || "").slice(0, 10) >= cut).map((w: any) => ({ id: w.id, name: w.name, start: w.start, end: w.end, duration: w.duration, distance: w.distance, activeEnergyBurned: w.activeEnergyBurned, avgHeartRate: w.avgHeartRate, heartRate: w.heartRate && !Array.isArray(w.heartRate) ? w.heartRate : undefined }));
      let points = 0; const days = new Set<number>();
      if (!metrics.length && !workouts.length) throw new Error("Nothing from the last 120 days was in that file.");
      for (const m of metrics) { setMsg(`Sending ${m.name.replace(/_/g, " ")}…`); const r = await post({ metrics: [m] }); points += r.points; days.add(r.days); }
      for (let i = 0; i < workouts.length; i += 40) { setMsg("Sending workouts…"); const r = await post({ workouts: workouts.slice(i, i + 40) }); points += r.points; }
      setMsg(`Loaded ${points.toLocaleString("en-US")} readings from the last 120 days.`); router.refresh();
    } catch (err: any) { setMsg(err.message || "That file couldn't be read."); }
    finally { setBusy(false); e.target.value = ""; }
  }
  return (<div>
    <input type="file" accept=".json,application/json" id="hae" onChange={pick} disabled={busy} style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} />
    <div className="row-btns" style={{ marginTop: 10 }}><label htmlFor="hae" className="btn" style={{ cursor: "pointer" }}>{busy ? "Working…" : "Choose an export file"}</label></div>
    {msg ? <p className="small" style={{ marginTop: 10 }} role="status">{msg}</p> : null}
  </div>);
}
