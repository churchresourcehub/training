"use client";
import { useState } from "react";
import type { DayRead } from "@/lib/types";

export default function Read({ date, initial, ready, hasData }: { date: string; initial: DayRead | null; ready: boolean; hasData: boolean }) {
  const [read, setRead] = useState(initial), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  async function go() {
    setBusy(true); setErr("");
    try { const r = await fetch("/api/analyze", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ date }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error || "That didn't work."); setRead(j); }
    catch (e: any) { setErr(e.message || "That didn't work."); } finally { setBusy(false); }
  }
  return (<section className="panel read">
    <h2 className="head t-heart">What this day says</h2>
    {read ? <>
      <p className="read-h">{read.headline}</p>
      {read.body.map((p, i) => <p key={i} className="read-p">{p}</p>)}
      {read.next ? <p className="read-n">{read.next}</p> : null}
      <div className="row-btns" style={{ alignItems: "center" }}><button className="btn sm" onClick={go} disabled={busy}>{busy ? "Reading…" : "Read it again"}</button>
        <span className="small mute">Written by Claude from this day's numbers. It can be wrong, and it isn't medical advice.</span></div>
    </> : <>
      <p className="mute" style={{ marginTop: 8, maxWidth: 520 }}>{!ready ? "This needs the Anthropic key from Setup." : hasData ? "Get a plain-language read of this day's numbers against what's normal for you." : "Nothing was recorded on this day, so there's nothing to read."}</p>
      {ready && hasData ? <div className="row-btns"><button className="btn go" onClick={go} disabled={busy}>{busy ? "Reading…" : "Explain this day"}</button></div> : null}
    </>}
    {err ? <p className="small warn" style={{ marginTop: 10 }} role="alert">{err}</p> : null}
  </section>);
}
