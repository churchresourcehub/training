import { loadRecipes } from "@/lib/kitchen";
import { loadPeople, me, nameOf } from "@/lib/people";
import { AiAsk } from "../../ai-ask";
import { AddRecipe } from "../forms";
export const dynamic = "force-dynamic";
export default async function Recipes() {
  const p = await me(), [all, people] = await Promise.all([loadRecipes(), loadPeople()]);
  const by = (id: string) => (id === p.id ? "you" : people.find((x) => x.id === id) ? nameOf(people.find((x) => x.id === id)!) : "someone");
  return (<main className="shell"><div className="dayhead"><div><h1>Recipes</h1><div className="when">One box for the whole group. Anyone can add to it.</div></div></div>
    <div className="cols flip"><div>{p.ai ? null : <AiAsk on={false} />}<AddRecipe empty={!all.length} /></div>
      <div>{all.length ? <div className="cards">{all.map((r) => <a className="rcard" key={r.id} href={`/meals/recipes/${r.id}`}><strong>{r.title}</strong><span className="small mute">{[r.minutes ? `${r.minutes} min` : "", `serves ${r.serves}`].filter(Boolean).join(", ")}</span>{r.per ? <span className="rnum"><b className="bib">{r.per.kcal}</b> kcal <b className="bib">{r.per.protein}</b> g protein</span> : null}<span className="small mute">Added by {by(r.by)}</span></a>)}</div> : <section className="panel"><p className="mute">Nothing here yet. Add your own, or load six simple ones to start.</p></section>}</div></div></main>);
}
