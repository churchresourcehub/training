"use client";
import { APP } from "@/lib/brand";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Camera, Check } from "../icons";
import { shrink } from "@/lib/shrink";
import { SLOTS, AISLES, fmtIng, type Planned, type Slot, type Recipe, type Grocery } from "@/lib/cook";
async function api(url: string, body: any, method = "POST") { const r = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "That didn't save. Try again."); return j; }
function useApi() { const router = useRouter(), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  return { busy, err: err ? <p className="small warn" role="alert" style={{ marginTop: 10 }}>{err}</p> : null, router, go: async (url: string, body: any, method?: string) => { setBusy(true); setErr(""); try { const j = await api(url, body, method); router.refresh(); return j; } catch (e: any) { setErr(e.message); return null; } finally { setBusy(false); } } }; }

type Pick = { id: string; title: string; serves: number; kcal?: number; minutes?: number };
export function Day({ date, name, sub, state, meals, recipes }: { date: string; name: string; sub: string; state: string; meals: Planned[]; recipes: Pick[] }) {
  const [slot, setSlot] = useState<Slot | null>(null), [q, setQ] = useState(""), [ate, setAte] = useState<string[]>([]), { go, busy, err } = useApi();
  const hits = recipes.filter((r) => r.title.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6);
  const add = async (b: any) => { if (await go("/api/meals", { op: "add", date, slot, ...b })) { setSlot(null); setQ(""); } };
  return (<section className={"panel mday " + state}><h2 className="head">{name} <span className="small mute" style={{ fontWeight: 400 }}>{sub}</span></h2>
    {SLOTS.map((s) => <div className="slot" key={s}><span className="small mute">{s}</span><div>
      {meals.filter((m) => m.slot === s).map((m) => { const r = recipes.find((x) => x.id === m.recipe); return (<div className="pm" key={m.id}>{r ? <a href={`/meals/recipes/${r.id}`}><strong>{r.title}</strong></a> : <strong>{m.text}</strong>}
        <div className="pm-c">{r ? <><button className="tiny" aria-label={`Fewer servings of ${r.title}`} disabled={busy || m.serves <= 1} onClick={() => go("/api/meals", { op: "serves", date, id: m.id, serves: m.serves - 1 })}>−</button><span className="small mute">{m.serves} serving{m.serves === 1 ? "" : "s"}</span><button className="tiny" aria-label={`More servings of ${r.title}`} disabled={busy} onClick={() => go("/api/meals", { op: "serves", date, id: m.id, serves: m.serves + 1 })}>+</button></> : null}
          {r?.kcal && state ? <button className="tiny wide" disabled={busy || ate.includes(m.id)} onClick={async () => { if (await go("/api/meals", { op: "ate", date, recipe: r.id })) setAte([...ate, m.id]); }}>{ate.includes(m.id) ? "Logged" : "I ate this"}</button> : null}
          <button className="tiny" aria-label={`Remove ${m.text}`} disabled={busy} onClick={() => go("/api/meals", { op: "remove", date, id: m.id })}>×</button></div></div>); })}
      {slot === s ? <form className="picker" onSubmit={(e) => { e.preventDefault(); if (q.trim()) add({ text: q }); }}>
        <label className="sr" htmlFor={"q" + date}>Find a recipe or type a meal</label><input id={"q" + date} type="text" autoFocus value={q} placeholder="Find a recipe, or type a meal" onChange={(e) => setQ(e.target.value)} />
        {hits.map((r) => <button type="button" className="opt" key={r.id} disabled={busy} onClick={() => add({ recipe: r.id })}>{r.title}<span className="small mute">{[r.minutes ? `${r.minutes} min` : "", r.kcal ? `${r.kcal} kcal` : ""].filter(Boolean).join(", ")}</span></button>)}
        <div className="row-btns" style={{ marginTop: 8 }}>{q.trim() ? <button className="btn sm go" disabled={busy}>Add "{q.trim().slice(0, 24)}"</button> : null}<button type="button" className="btn sm" onClick={() => { setSlot(null); setQ(""); }}>Cancel</button></div></form>
        : <button className="addm" onClick={() => { setSlot(s); setQ(""); }} aria-label={`Add ${s.toLowerCase()} on ${name}`}>+ Add</button>}</div></div>)}{err}</section>);
}
export function Build({ week, any }: { week: string; any: boolean }) {
  const { go, busy, err, router } = useApi();
  return <div style={{ marginTop: 16 }}><button className="btn go" disabled={busy || !any} onClick={async () => { if (await go("/api/groceries", { op: "build", week })) router.push("/meals/groceries"); }}>{busy ? "Adding it up…" : "Make the grocery list"}</button><p className="small mute" style={{ marginTop: 8 }}>{any ? "Adds up the ingredients from today through Sunday." : "Plan at least one recipe and this adds up what to buy."}</p>{err}</div>;
}

export function AddRecipe({ empty }: { empty: boolean }) {
  const [link, setLink] = useState(""), [text, setText] = useState(""), [img, setImg] = useState<string | null>(null), [hand, setHand] = useState(false), [pe, setPe] = useState(""), file = useRef<HTMLInputElement>(null), { go, busy, err, router } = useApi();
  async function pick(e: React.ChangeEvent<HTMLInputElement>) { const f = e.target.files?.[0]; if (!f) return; setPe(""); try { setImg(await shrink(f, 1600)); } catch { setPe("That photo couldn't be read. Try another one."); } }
  async function read() { const j = await go("/api/recipes", { op: "read", link, text, image: img }); if (j) router.push(`/meals/recipes/${j.id}`); }
  if (hand) return <section className="panel"><h2 className="head">Write a recipe</h2><RecipeForm onDone={(id) => { setHand(false); if (id) router.push(`/meals/recipes/${id}`); }} /></section>;
  return (<section className="panel"><h2 className="head t-food">Add a recipe</h2>
    <input ref={file} id="rp" type="file" accept="image/*" onChange={pick} style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} />
    <form style={{ marginTop: 14 }} onSubmit={(e) => { e.preventDefault(); if (link.trim() && !busy) read(); }}><label htmlFor="rl">Paste a link</label>
      <div className="askbar" style={{ marginTop: 6 }}><input id="rl" type="text" inputMode="url" autoComplete="off" autoCapitalize="none" spellCheck={false} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" /><button className="btn go" disabled={busy || !link.trim()}>{busy && link.trim() ? "Reading…" : "Get it"}</button></div>
      <p className="small mute" style={{ marginTop: 8 }}>Instagram, TikTok, YouTube, Facebook, Pinterest or any recipe site.</p></form>{err}
    <div className="shoot" style={{ marginTop: 18, paddingTop: 18, borderTop: "1px solid var(--line)" }}><label htmlFor="rp" className="cam" aria-label="Add a photo of a recipe or a dish">{img ? <img src={img} alt="" /> : <Camera />}</label><p className="small mute">Or paste the recipe itself, add a photo of a cookbook page or a dish, or say what you want. {APP} writes the card and estimates the nutrition.</p></div>
    <label className="sr" htmlFor="rt">Recipe or idea</label><textarea id="rt" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="High-protein pasta for four, ready in 30 minutes" style={{ marginTop: 14 }} />
    <div className="row-btns"><button className="btn go" disabled={busy || (!text.trim() && !img && !link.trim())} onClick={read}>{busy ? "Writing the card…" : "Make the card"}</button><button className="btn" onClick={() => setHand(true)}>Write it myself</button>{empty ? <button className="btn" disabled={busy} onClick={() => go("/api/recipes", { op: "starters" })}>Add six to start</button> : null}</div>{pe ? <p className="small warn">{pe}</p> : null}</section>);
}
export function RecipeForm({ r, onDone }: { r?: Recipe; onDone: (id?: string) => void }) {
  const [f, setF] = useState({ title: r?.title || "", serves: String(r?.serves || 4), minutes: String(r?.minutes || ""), ingredients: (r?.ingredients || []).map((i) => (i.qty ? `${Math.round(i.qty * 1000) / 1000} ${i.unit} ${i.item}`.replace(/\s+/g, " ") : i.item)).join("\n"), steps: (r?.steps || []).join("\n"), kcal: String(r?.per?.kcal || ""), protein: String(r?.per?.protein || ""), carbs: String(r?.per?.carbs || ""), fat: String(r?.per?.fat || "") });
  const { go, busy, err } = useApi(), N = (k: "serves" | "minutes" | "kcal" | "protein" | "carbs" | "fat", l: string) => <label>{l}<input type="number" min="0" inputMode="numeric" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  return (<form style={{ marginTop: 12, display: "grid", gap: 12 }} onSubmit={async (e) => { e.preventDefault(); const j = await go("/api/recipes", { op: r ? "edit" : "add", id: r?.id, title: f.title, serves: f.serves, minutes: f.minutes, ingredients: f.ingredients, steps: f.steps, per: { kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat, fiber: r?.per?.fiber || 0 } }); if (j) onDone(j.id); }}>
    <label>Name<input type="text" value={f.title} maxLength={90} onChange={(e) => setF({ ...f, title: e.target.value })} /></label><div className="mgrid" style={{ marginTop: 0 }}>{N("serves", "Serves")}{N("minutes", "Minutes")}</div>
    <label>Ingredients, one per line<textarea rows={8} value={f.ingredients} placeholder={"1 1/2 lb chicken thighs\n2 cups rice"} onChange={(e) => setF({ ...f, ingredients: e.target.value })} style={{ marginTop: 6 }} /></label>
    <label>Steps, one per line<textarea rows={6} value={f.steps} onChange={(e) => setF({ ...f, steps: e.target.value })} style={{ marginTop: 6 }} /></label>
    <p className="small mute">Nutrition for one serving, if you know it</p><div className="mgrid" style={{ marginTop: 0 }}>{N("kcal", "Calories")}{N("protein", "Protein, g")}{N("carbs", "Carbs, g")}{N("fat", "Fat, g")}</div>
    <div className="row-btns" style={{ marginTop: 0 }}><button className="btn go" disabled={busy || !f.title.trim()}>Save recipe</button><button type="button" className="btn" onClick={() => onDone()}>Cancel</button></div>{err}</form>);
}
export function RecipeView({ r, today, canDelete }: { r: Recipe; today: string; canDelete: boolean }) {
  const [n, setN] = useState(r.serves), [edit, setEdit] = useState(false), [ate, setAte] = useState(false), { go, busy, err, router } = useApi();
  if (edit) return <section className="panel"><h2 className="head">Edit recipe</h2><RecipeForm r={r} onDone={() => setEdit(false)} /></section>;
  return (<div className="cols"><div>{r.source || r.note ? <section className="panel">{r.source ? <p>From <a className="link" href={r.source.url} target="_blank" rel="noopener noreferrer nofollow">{r.source.site}</a></p> : null}{r.note ? <p className="small mute" style={r.source ? { marginTop: 6 } : undefined}>{r.note}</p> : null}</section> : null}
      <section className="panel"><div className="ch-head"><h2 className="head t-food">Ingredients</h2><div className="pm-c"><button className="tiny" aria-label="Fewer servings" disabled={n <= 1} onClick={() => setN(n - 1)}>−</button><span className="small">{n} serving{n === 1 ? "" : "s"}</span><button className="tiny" aria-label="More servings" onClick={() => setN(n + 1)}>+</button></div></div>
      <ul className="ings">{r.ingredients.map((i, k) => <li key={k}>{fmtIng(i, n / r.serves)}</li>)}</ul></section>
      <section className="panel"><h2 className="head t-chart">Steps</h2><div style={{ marginTop: 6 }}>{r.steps.map((s, i) => <div className="step" key={i}><span className="bib n">{i + 1}</span><p style={{ alignSelf: "center" }}>{s}</p></div>)}{!r.steps.length ? <p className="mute small">No steps written down.</p> : null}</div></section></div>
    <div><section className="panel"><h2 className="head t-flame">One serving</h2>{r.per ? <><div className="macros" style={{ marginTop: 12 }}><div><b className="bib">{r.per.kcal}</b>kcal</div><div><b className="bib">{r.per.protein}</b>g protein</div><div><b className="bib">{r.per.carbs}</b>g carbs</div><div><b className="bib">{r.per.fat}</b>g fat</div></div><p className="small mute" style={{ marginTop: 8 }}>An estimate.</p>
        <div className="row-btns"><button className="btn go" disabled={busy || ate} onClick={async () => { if (await go("/api/meals", { op: "ate", date: today, recipe: r.id })) setAte(true); }}>{ate ? "In your food log" : "I ate a serving"}</button></div></> : <p className="small mute" style={{ marginTop: 8 }}>No nutrition numbers yet. Edit the recipe to add them.</p>}
      <div className="row-btns"><button className="btn sm" onClick={() => setEdit(true)}>Edit</button>{canDelete ? <button className="btn sm" disabled={busy} onClick={async () => { if (window.confirm(`Delete ${r.title} for everyone?`) && (await go("/api/recipes", { id: r.id }, "DELETE"))) router.push("/meals/recipes"); }}>Delete</button> : null}</div>{err}</section></div></div>);
}

export function Groceries({ items }: { items: Grocery[] }) {
  const [text, setText] = useState(""), [flip, setFlip] = useState<Record<string, boolean>>({}), { go, busy, err, router } = useApi();
  // Two people can shop from one list, so it looks for the other person's ticks every so often.
  useEffect(() => { const see = () => { if (!document.hidden) router.refresh(); }, t = setInterval(see, 15000); document.addEventListener("visibilitychange", see); return () => { clearInterval(t); document.removeEventListener("visibilitychange", see); }; }, [router]);
  useEffect(() => { setFlip((f) => Object.fromEntries(Object.entries(f).filter(([id, v]) => items.some((i) => i.id === id && i.done !== v)))); }, [items]);
  const all = items.map((i) => ({ ...i, done: flip[i.id] ?? i.done })), left = all.filter((i) => !i.done).length;
  const tick = async (i: Grocery) => { setFlip((f) => ({ ...f, [i.id]: !i.done })); if (!(await go("/api/groceries", { op: "tick", id: i.id, done: !i.done }))) setFlip((f) => { const { [i.id]: _, ...r } = f; return r; }); };
  return (<><form className="askbar" onSubmit={async (e) => { e.preventDefault(); if (text.trim() && (await go("/api/groceries", { op: "add", text }))) setText(""); }} style={{ marginBottom: 14 }}><label className="sr" htmlFor="gi">Add an item</label><input id="gi" type="text" value={text} placeholder="Paper towels, coffee, 2 lb apples" onChange={(e) => setText(e.target.value)} /><button className="btn go" disabled={!text.trim()}>Add</button></form>{err}
    {!all.length ? <section className="panel"><p className="mute">Nothing on the list. Add things here, or make a list from <a className="link" href="/meals">this week's meals</a>.</p></section> : <p className="small mute" style={{ margin: "0 4px 12px" }} role="status">{left ? `${left} to get` : "Got everything."}</p>}
    <div className="aisles">{AISLES.map((a) => { const list = all.filter((i) => i.aisle === a).sort((x, y) => +x.done - +y.done || x.text.localeCompare(y.text)); return list.length ? <section className="panel" key={a}><h2 className="head">{a}</h2>{list.map((i) => <div className={"gro" + (i.done ? " done" : "")} key={i.id}><button className="tickrow" role="checkbox" aria-checked={i.done} onClick={() => tick(i)}><span className="box">{i.done ? <Check /> : null}</span>{i.text}</button><button className="tiny" aria-label={`Remove ${i.text}`} disabled={busy} onClick={() => go("/api/groceries", { op: "remove", id: i.id })}>×</button></div>)}</section> : null; })}</div>
    {all.some((i) => i.done) ? <div className="row-btns"><button className="btn sm" disabled={busy} onClick={() => go("/api/groceries", { op: "clear" })}>Clear what's ticked</button></div> : null}</>);
}
