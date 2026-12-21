"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { mileSplits } from "@/lib/health";

// Reads a Health Auto Export JSON file in the browser, keeps only what the hub uses, and sends it one calendar year at a time.
export default function Upload() {
  const router = useRouter();
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  async function post(data: any, whole?: any) {
    const r = await fetch("/api/import", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ data, whole }) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `Upload failed (${r.status}).`); return j as { days: number; points: number };
  }
  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return;
    setBusy(true); setMsg("Reading the file…");
    try {
      if (f.size > 250e6) throw new Error("That file is too big to read in a browser. Export again with workout routes and workout metadata turned off, and it will be a few megabytes.");
      const root = JSON.parse(await f.text()); const d = root.data ?? root;
      const yr = (s: any) => String(s || "").slice(0, 4);
      const years = new Map<string, { metrics: Map<string, any>; workouts: any[] }>();
      const slot = (y: string) => { if (!years.has(y)) years.set(y, { metrics: new Map(), workouts: [] }); return years.get(y)!; };
      for (const m of d.metrics || []) { if (!m?.name) continue;
        for (const p of m.data || []) { const y = yr(p.date || p.sleepEnd); if (!/^\d{4}$/.test(y) || y < "2000") continue; const ms = slot(y).metrics;
          if (!ms.has(m.name)) ms.set(m.name, { name: m.name, units: m.units, data: [] }); const { source, ...rest } = p; ms.get(m.name).data.push(rest); } }
      // Workouts carry GPS routes and second-by-second heart rate. Only the summary fields are sent.
      const obj = (x: any) => (x && !Array.isArray(x) && typeof x === "object" ? { qty: x.qty, units: x.units } : undefined);
      for (const w of d.workouts || []) { const y = yr(w.start); if (!/^\d{4}$/.test(y)) continue;
        slot(y).workouts.push({ id: w.id, name: w.name, start: w.start, end: w.end, duration: w.duration, location: w.location, distance: obj(w.distance), activeEnergyBurned: obj(w.activeEnergyBurned), totalEnergy: obj(w.totalEnergy), avgHeartRate: obj(w.avgHeartRate), maxHeartRate: obj(w.maxHeartRate), elevationUp: obj(w.elevationUp), hubSplits: mileSplits(w), hubKind: w.hubKind, hubLoad: w.hubLoad, hubTE: w.hubTE, hubPlace: w.hubPlace, hubSrc: w.hubSrc, hubSteps: w.hubSteps }); }
      if (!years.size) throw new Error("Nothing the hub tracks was in that file.");
      const order = [...years.keys()].sort(); let points = 0, days = 0, first = "9999", last = "0000";
      for (const part of years.values()) { for (const m of part.metrics.values()) for (const p of m.data) { const d = String(p.date || "").slice(0, 10); if (d < first) first = d; if (d > last) last = d; }
        for (const w of part.workouts) { const d = String(w.start || "").slice(0, 10); if (d < first) first = d; if (d > last) last = d; } }
      for (const y of order) { setMsg(`Sending ${y}…`); const part = years.get(y)!;
        const r = await post({ metrics: [...part.metrics.values()], workouts: part.workouts }); points += r.points; days += r.days; }
      await post({ metrics: [], workouts: [] }, { points, first, last });
      setMsg(`Loaded ${points.toLocaleString("en-US")} readings across ${days.toLocaleString("en-US")} days, ${order[0]} to ${order[order.length - 1]}.`); router.refresh();
    } catch (err: any) { setMsg(err.message || "That file couldn't be read."); }
    finally { setBusy(false); e.target.value = ""; }
  }
  return (<div>
    <input type="file" accept=".json,application/json" id="hae" onChange={pick} disabled={busy} style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} />
    <div className="row-btns" style={{ marginTop: 10 }}><label htmlFor="hae" className="btn" style={{ cursor: "pointer", color: "var(--foam)" }}>{busy ? "Working…" : "Choose an export file"}</label></div>
    {msg ? <p className="small" style={{ marginTop: 10 }} role="status">{msg}</p> : null}
  </div>);
}
