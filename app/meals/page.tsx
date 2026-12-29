import { kitchen, loadRecipes, loadWeek } from "@/lib/kitchen";
import { loadPeople, nameOf } from "@/lib/people";
import { today, addDays, mondayOf, pretty, weekdayLong } from "@/lib/dates";
import { Day, Build } from "./forms";
export const dynamic = "force-dynamic";
export default async function Meals({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  const sp = await searchParams, t = today(), now = mondayOf(t), mon = /^\d{4}-\d{2}-\d{2}$/.test(sp.w || "") && !Number.isNaN(Date.parse(sp.w!)) ? mondayOf(sp.w!) : now;
  const k = await kitchen(), [recipes, plan, people] = await Promise.all([loadRecipes(), loadWeek(k.week(mon)), loadPeople()]);
  const mates = people.filter((x) => x.kitchen === k.p.kitchen && x.id !== k.p.id).map(nameOf), days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const list = recipes.map((r) => ({ id: r.id, title: r.title, serves: r.serves, kcal: r.per?.kcal, minutes: r.minutes }));
  return (<main className="shell">
    <div className="dayhead"><div><h1>{mon === now ? "This week" : mon === addDays(now, 7) ? "Next week" : pretty(mon)}</h1><div className="when">{pretty(mon)} to {pretty(addDays(mon, 6))}{mates.length ? `, shared with ${mates.join(" and ")}` : ""}</div></div>
      <div className="daynav"><a className="btn sm" href={`/meals?w=${addDays(mon, -7)}`} aria-label="Week before">‹</a>{mon !== now ? <a className="btn sm" href="/meals">This week</a> : null}<a className="btn sm" href={`/meals?w=${addDays(mon, 7)}`} aria-label="Week after">›</a></div></div>
    {!recipes.length ? <section className="panel nudge" style={{ marginBottom: 14 }}><div><h2 className="head">No recipes yet</h2><p className="small mute" style={{ marginTop: 4 }}>Add a few and you can drop them into any day. You can also just type a meal in.</p></div><a className="btn go sm" href="/meals/recipes">Add recipes</a></section> : null}
    <div className="mealweek">{days.map((d) => <Day key={d} date={d} name={weekdayLong(d)} sub={pretty(d)} state={d === t ? "today" : d < t ? "past" : ""} meals={plan[d] || []} recipes={list} />)}</div>
    {addDays(mon, 6) >= t ? <Build week={mon} any={days.some((d) => d >= t && (plan[d] || []).some((m) => m.recipe))} /> : null}
  </main>);
}
