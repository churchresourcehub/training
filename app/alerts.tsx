"use client";
import { APP } from "@/lib/brand";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
const post = async (b: any) => { const r = await fetch("/api/me", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "That didn't save. Try again."); return j; };
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0));
const able = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
async function current() { if (!able()) return null; const reg = await navigator.serviceWorker.getRegistration("/"); return reg ? reg.pushManager.getSubscription() : null; }
async function save(sub: PushSubscription, test = false) { const j = sub.toJSON(); return post({ device: { endpoint: sub.endpoint, p256dh: j.keys?.p256dh, auth: j.keys?.auth, test } }); }

// This phone or browser. Apple only allows alerts from a site that was added to the Home Screen, so an iPhone in Safari gets told that instead of a dead button.
export function Device({ keyPub, any }: { keyPub: string; any: boolean }) {
  const [st, setSt] = useState<"" | "off" | "on" | "blocked" | "home" | "none">(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { (async () => {
    if (!able()) return setSt(/iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "home" : "none");
    if (Notification.permission === "denied") return setSt("blocked");
    const sub = await current(); setSt(sub ? "on" : "off"); if (sub) save(sub).catch(() => {});
  })().catch(() => setSt("none")); }, []);
  async function on() { setBusy(true); setMsg("");
    try {
      if ((await Notification.requestPermission()) !== "granted") { setSt(Notification.permission === "denied" ? "blocked" : "off"); return; }
      await navigator.serviceWorker.register("/sw.js"); const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(keyPub) }));
      const j = await save(sub, true); setSt("on"); setMsg(j.sent ? "On. A test alert is on its way." : "Saved, but the test alert didn't go through.");
    } catch (e: any) { setMsg(e.message || "That didn't work. Try again."); } finally { setBusy(false); } }
  async function off() { setBusy(true); try { await drop(); setSt("off"); setMsg(""); } catch (e: any) { setMsg(e.message); } setBusy(false); }
  if (!st) return null;
  return (<div className="linkbox small">{st === "home" ? <p><strong>Alerts need the Home Screen app.</strong> In Safari, tap Share, then Add to Home Screen. Open {APP} from that icon and come back here.</p>
    : st === "none" ? <p>This browser can't show alerts.</p> : st === "blocked" ? <p>Alerts are blocked for {APP} on this device. Allow them in its notification settings, then come back.</p>
    : <><p><strong>{st === "on" ? "Alerts are on for this device." : "Alerts are off on this device."}</strong> {st === "on" && !any ? "Now pick a friend to hear about." : `At most one a day per friend. It goes out when their numbers reach ${APP}, so a phone that syncs late means a late alert.`}</p>
      <div className="row-btns"><button className={"btn sm" + (st === "on" ? "" : " go")} disabled={busy} onClick={st === "on" ? off : on}>{st === "on" ? "Turn off here" : "Turn on alerts"}</button></div></>}
    {msg ? <p role="status" style={{ marginTop: 8 }}>{msg}</p> : null}</div>);
}
async function drop() { const sub = await current(); if (!sub) return; await post({ device: { off: true, endpoint: sub.endpoint } }); await sub.unsubscribe(); }
export function Bell({ id, name, on }: { id: string; name: string; on: boolean }) {
  const router = useRouter(), [v, setV] = useState(on);
  return <button className={"btn sm" + (v ? " pick" : "")} aria-pressed={v} aria-label={`Alert me when ${name} has a full sun`} onClick={async () => { setV(!v); try { await post({ alert: { id, on: !v } }); router.refresh(); } catch { setV(v); } }}>{v ? "Alert on" : "Alert me"}</button>;
}
// Signing out also stops this device's alerts, so the next person to use it doesn't get them.
export function SignOut() {
  const [busy, setBusy] = useState(false);
  return <form method="post" action="/api/logout" className="row-btns" onSubmit={async (e) => { if (busy) return; e.preventDefault(); const f = e.currentTarget; setBusy(true); try { await Promise.race([drop(), new Promise((r) => setTimeout(r, 4000))]); } catch {} f.submit(); }}><button className="btn sm">Sign out</button></form>;
}
