"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function SyncKey({ has }: { has: boolean }) {
  const router = useRouter(), [key, setKey] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  async function make() {
    if (has && !window.confirm("Make a new key? The old one stops working, so you'd need to paste the new one into both automations.")) return;
    setBusy(true); setMsg("");
    const r = await fetch("/api/me", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ syncKey: true }) }), j = await r.json().catch(() => ({}));
    setBusy(false); if (!r.ok) { setMsg(j.error || "That didn't work. Try again."); return; } setKey(j.key); router.refresh();
  }
  if (key) return (<div className="linkbox"><p className="small">Copy this now. It won't be shown again. The header value starts with Bearer.</p><code style={{ display: "block", marginTop: 8 }}>Bearer {key}</code>
    <div className="row-btns"><button className="btn go sm" onClick={async () => { try { await navigator.clipboard.writeText(`Bearer ${key}`); setMsg("Copied, with Bearer included."); } catch { setMsg("Press and hold the key to copy it."); } }}>Copy</button><button className="btn sm" onClick={() => { setKey(""); setMsg(""); }}>Done</button></div>{msg ? <p className="small mute" style={{ marginTop: 8 }} role="status">{msg}</p> : null}</div>);
  return <div className="row-btns"><button className={"btn sm" + (has ? "" : " go")} disabled={busy} onClick={make}>{has ? "Make a new key" : "Make my key"}</button>{msg ? <span className="small warn">{msg}</span> : null}</div>;
}
