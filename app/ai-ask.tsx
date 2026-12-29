"use client";
import { APP } from "@/lib/brand";
import { useState } from "react";
import { useRouter } from "next/navigation";
// Asks before anything goes to Claude. The server refuses to send until this has been agreed to, so skipping it here changes nothing.
export function AiAsk({ on }: { on: boolean }) {
  const router = useRouter(), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const set = async (ai: boolean) => { setBusy(true); setErr(""); const r = await fetch("/api/me", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ai }) }).catch(() => null); if (!r?.ok) setErr("That didn't save. Try again."); setBusy(false); router.refresh(); };
  return (<section className="panel ai"><h2 className="head">{on ? "Claude is on" : `Can ${APP} use Claude?`}</h2>
    <p className="small mute" style={{ marginTop: 8 }}>Some features work by sending information to Claude, an AI service run by a company called Anthropic:</p>
    <ul className="plain small"><li>Logging a meal sends your photo and note, plus the names of foods you've logged before.</li><li>Reading a recipe sends the text, photo or page you gave it.</li><li>Explaining a day sends that day's health numbers, food totals, workouts and note, plus recent weeks to compare with.</li><li>Asking about your history sends your workout and health record.</li></ul>
    <p className="small mute" style={{ marginTop: 8 }}>Your name isn't sent. {on ? "Turn this off and nothing more is sent. You can still type everything in." : "Say no and everything else still works. You can type meals and recipes in yourself."}</p>
    <div className="row-btns">{on ? <button className="btn sm" disabled={busy} onClick={() => set(false)}>Turn Claude off</button> : <button className="btn go sm" disabled={busy} onClick={() => set(true)}>Yes, allow it</button>}{err ? <span className="small warn" role="alert">{err}</span> : null}</div></section>);
}
