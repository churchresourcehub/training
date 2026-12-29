"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Share } from "@/lib/people";
async function send(url: string, body: any) { const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "That didn't save. Try again."); return j; }
function useSend() {
  const router = useRouter(), [busy, setBusy] = useState(false), [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);
  async function go(url: string, body: any, ok = "Saved.") { setBusy(true); setMsg(null); try { const j = await send(url, body); if (ok) setMsg({ t: ok }); router.refresh(); return j; } catch (e: any) { setMsg({ t: e.message, bad: true }); return null; } finally { setBusy(false); } }
  return { go, busy, note: msg ? <p className={"small" + (msg.bad ? " warn" : " mute")} style={{ marginTop: 10 }} role="status">{msg.t}</p> : null };
}

export function Name({ name }: { name: string }) {
  const [v, setV] = useState(name), { go, busy, note } = useSend();
  return (<form onSubmit={(e) => { e.preventDefault(); go("/api/me", { name: v }); }} style={{ marginTop: 10 }}>
    <label className="sr" htmlFor="nm">Your name</label><input id="nm" type="text" value={v} maxLength={30} onChange={(e) => setV(e.target.value)} placeholder="What the group calls you" />
    <div className="row-btns"><button className="btn sm" disabled={busy || !v.trim() || v === name}>Save name</button></div>{note}</form>);
}
export function Sharing({ share }: { share: Share }) {
  const [s, setS] = useState(share), { go, note } = useSend();
  const flip = async (k: keyof Share) => { const n = { ...s, [k]: !s[k] }; setS(n); if (!(await go("/api/me", { share: n }))) setS(s); };
  return (<div><label className="check"><input type="checkbox" checked={s.steps} onChange={() => flip("steps")} />My step counts</label>
    <label className="check"><input type="checkbox" checked={s.workouts} onChange={() => flip("workouts")} />How many workouts I did and how long they were</label>{note}</div>);
}
export function Password() {
  const [old, setOld] = useState(""), [pw, setPw] = useState(""), { go, busy, note } = useSend();
  return (<form onSubmit={async (e) => { e.preventDefault(); if (await go("/api/me", { old, password: pw }, "Password changed.")) { setOld(""); setPw(""); } }} style={{ marginTop: 10, display: "grid", gap: 10 }}>
    <label>Current password<input type="password" autoComplete="current-password" value={old} onChange={(e) => setOld(e.target.value)} /></label>
    <label>New password<input type="password" autoComplete="new-password" minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} /></label>
    <div><button className="btn sm" disabled={busy || !old || pw.length < 8}>Change password</button>{note}</div></form>);
}

type Row = { id: string; name: string; color: string; kitchen: string; state: string };
export function People({ people }: { people: Row[] }) {
  const [name, setName] = useState(""), [kitchen, setKitchen] = useState("own"), [link, setLink] = useState<{ name: string; url: string } | null>(null), [copied, setCopied] = useState(false);
  const { go, busy, note } = useSend();
  // A kitchen is named after everyone in it
  const kitchens = [...new Set(people.map((p) => p.kitchen))].map((k) => ({ k, label: people.filter((p) => p.kitchen === k).map((p) => p.name).join(" and ") }));
  const show = (n: string, j: any) => { if (j?.link) { setLink({ name: n, url: j.link }); setCopied(false); } };
  async function share() { if (!link) return; try { if (navigator.share) await navigator.share({ title: "Join me on Monday", url: link.url }); else { await navigator.clipboard.writeText(link.url); setCopied(true); } } catch {} }
  return (<section className="panel"><h2 className="head">People</h2>
    <div style={{ marginTop: 6 }}>{people.map((p) => <div key={p.id} className="person"><span className="face" style={{ background: p.color }}>{p.name.slice(0, 1).toUpperCase()}</span>
      <div><strong>{p.name}</strong><div className="small mute">{p.state === "owner" ? "Runs Monday" : p.state === "in" ? "Joined" : "Invited, hasn't joined yet"}</div>
        {p.state !== "owner" ? <div className="row-btns" style={{ marginTop: 8 }}>
          <label className="sr" htmlFor={"k" + p.id}>Kitchen for {p.name}</label>
          <select id={"k" + p.id} className="pick-s" value={p.kitchen === p.id ? "own" : p.kitchen} disabled={busy} onChange={(e) => go("/api/people", { op: "kitchen", id: p.id, kitchen: e.target.value }, "Kitchen changed.")}>
            <option value="own">Own kitchen</option>{kitchens.filter((k) => k.k !== p.id).map((k) => <option key={k.k} value={k.k}>Kitchen: {k.label}</option>)}</select>
          <button className="btn sm" disabled={busy} onClick={async () => show(p.name, await go("/api/people", { op: "link", id: p.id }, ""))}>{p.state === "in" ? "Reset password" : "New link"}</button>
          <button className="btn sm" disabled={busy} onClick={() => { if (window.confirm(`Remove ${p.name}? They'll be signed out and their phone will stop syncing. Their saved data stays in storage.`)) go("/api/people", { op: "remove", id: p.id }, "Removed."); }}>Remove</button></div> : null}</div></div>)}</div>
    {link ? <div className="linkbox"><p className="small"><strong>{link.name}'s link.</strong> Send it only to them. It works once and lasts two weeks, and it won't be shown again.</p><code style={{ display: "block", marginTop: 8 }}>{link.url}</code>
      <div className="row-btns"><button className="btn go sm" onClick={share}>{copied ? "Copied" : "Send link"}</button><button className="btn sm" onClick={() => setLink(null)}>Done</button></div></div> : null}
    <form onSubmit={async (e) => { e.preventDefault(); const n = name.trim(), j = await go("/api/people", { op: "add", name: n, kitchen }, ""); if (j) { show(n, j); setName(""); } }} style={{ marginTop: 16, display: "grid", gap: 10 }}>
      <label>Add someone<input type="text" value={name} maxLength={30} placeholder="First name" onChange={(e) => setName(e.target.value)} /></label>
      <label>Whose meal plan and grocery list?<select className="pick-s wide" value={kitchen} onChange={(e) => setKitchen(e.target.value)}><option value="own">Their own</option>{kitchens.map((k) => <option key={k.k} value={k.k}>Shared with {k.label}</option>)}</select></label>
      <div><button className="btn go" disabled={busy || !name.trim()}>Make invite link</button>{note}</div>
    </form></section>);
}

export function Look({ now }: { now: string }) {
  const [v, setV] = useState(now);
  const set = (k: string) => { setV(k); document.cookie = `look=${k}; path=/; max-age=31536000; samesite=lax`; if (k === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = k; };
  return (<><div className="chips seg3" role="group" aria-label="Look">{[["auto", "Match phone"], ["light", "Light"], ["dark", "Dark"]].map(([k, l]) => <button key={k} className={"chip" + (v === k ? " on" : "")} aria-pressed={v === k} onClick={() => set(k)}>{l}</button>)}</div>
    <p className="small mute" style={{ marginTop: 10 }}>Saved on this device only.</p></>);
}
