"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ROUTINES, KINDS } from "@/lib/routines";
import { FEEL, type Extra } from "@/lib/types";
import { SportIcon, Check } from "./icons";

async function save(body: any) { await fetch("/api/daylog", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); }
const kindColor: Record<string, string> = { Strength: "var(--lift)", HIIT: "var(--rest)", Stretch: "var(--fuel)" };

export function Feel({ date, feel, note }: { date: string; feel?: number; note?: string }) {
  const router = useRouter();
  const [f, setF] = useState(feel || 0), [n, setN] = useState(note || ""), [saved, setSaved] = useState(false);
  async function pick(v: number) { setF(v); await save({ date, feel: v }); router.refresh(); }
  async function keep() { await save({ date, note: n }); setSaved(true); router.refresh(); }
  return (<div style={{ marginTop: 14 }}>
    <div className="small mute">How did it feel?</div>
    <div className="row-btns" style={{ marginTop: 8 }}>
      {[1, 2, 3, 4, 5].map((v) => <button key={v} className={"btn sm" + (f === v ? " go" : "")} onClick={() => pick(v)} aria-pressed={f === v}>{FEEL[v]}</button>)}
    </div>
    <textarea rows={2} placeholder="Anything worth remembering about this one?" value={n} onChange={(e) => { setN(e.target.value); setSaved(false); }} style={{ marginTop: 10 }} />
    {n !== (note || "") || saved ? <div className="row-btns" style={{ marginTop: 8 }}><button className="btn sm" onClick={keep} disabled={saved}>{saved ? "Note saved" : "Save note"}</button></div> : null}
  </div>);
}

export function MarkDone({ date, sport, done }: { date: string; sport: string; done: boolean }) {
  const router = useRouter(); const [busy, setBusy] = useState(false);
  return <button className="btn sm" disabled={busy} onClick={async () => { setBusy(true); await save({ date, mark: { sport, done: !done } }); setBusy(false); router.refresh(); }}>{done ? "Undo mark" : "Mark done"}</button>;
}

export function Optional({ date, extras, sunday }: { date: string; extras: Extra[]; sunday: boolean }) {
  const router = useRouter();
  const [kind, setKind] = useState<string | null>(null), [open, setOpen] = useState<string | null>(null), [busy, setBusy] = useState(false);
  async function logIt(id: string) { const r = ROUTINES.find((x) => x.id === id)!; setBusy(true); await save({ date, addExtra: { kind: r.kind, name: r.name, min: r.min } }); setBusy(false); setKind(null); setOpen(null); router.refresh(); }
  async function undo(id: string) { setBusy(true); await save({ date, removeExtra: id }); setBusy(false); router.refresh(); }
  return (<div>
    {extras.map((x) => <div className="slab" key={x.id} style={{ marginBottom: 12 }}>
      <div className="block" style={{ background: kindColor[x.kind] || "var(--lift)" }}><SportIcon sport={x.kind} /><div><div className="bib">{x.min}</div><small>min</small></div></div>
      <div className="what"><h3>{x.name}<span className="done-tag"><Check /> Done</span></h3><p>{x.kind}</p><div className="row-btns"><button className="btn sm" disabled={busy} onClick={() => undo(x.id)}>Remove</button></div></div>
    </div>)}
    <p className="mute" style={{ fontSize: 14.5 }}>{extras.length ? "Want another?" : "Nothing scheduled. Pick one if you feel up for it."}{sunday ? " Stretching is the smart pick with the long run tomorrow." : ""}</p>
    <div className="row-btns">
      {KINDS.map((k) => <button key={k.kind} className={"btn" + (kind === k.kind ? " pick" : "")} onClick={() => { setKind(kind === k.kind ? null : k.kind); setOpen(null); }} aria-expanded={kind === k.kind}>{k.kind}</button>)}
    </div>
    {kind ? <div style={{ marginTop: 6 }}>
      {ROUTINES.filter((r) => r.kind === kind).map((r) => <div key={r.id} className="sess" style={{ gridTemplateColumns: "10px 1fr auto" }}>
        <i style={{ background: kindColor[r.kind] }} />
        <div><button onClick={() => setOpen(open === r.id ? null : r.id)} style={{ all: "unset", cursor: "pointer", fontWeight: 600 }} aria-expanded={open === r.id}>{r.name}</button>
          <div className="small mute">{r.why}</div>
          {open === r.id ? <><ul style={{ margin: "8px 0 0", paddingLeft: 18, fontSize: 14.5 }}>{r.steps.map((s) => <li key={s}>{s}</li>)}</ul>
            <div className="row-btns"><button className="btn sm go" disabled={busy} onClick={() => logIt(r.id)}>I did this</button></div></> : null}
        </div>
        <span className="bib m">{r.min}<small className="mute" style={{ font: "400 12px var(--font)", marginLeft: 3 }}>min</small></span>
      </div>)}
    </div> : null}
  </div>);
}
