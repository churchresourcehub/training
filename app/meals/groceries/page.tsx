import { kitchen, loadList } from "@/lib/kitchen";
import { loadPeople, nameOf } from "@/lib/people";
import { Groceries } from "../forms";
export const dynamic = "force-dynamic";
export default async function Page() {
  const k = await kitchen(), [doc, people] = await Promise.all([loadList(k.list), loadPeople()]), mates = people.filter((x) => x.kitchen === k.p.kitchen && x.id !== k.p.id).map(nameOf);
  return (<main className="shell"><div className="dayhead"><div><h1>Groceries</h1><div className="when">{mates.length ? `Shared with ${mates.join(" and ")}. Ticks show up for everyone.` : "Your list. Tap a thing when it's in the cart."}</div></div></div><Groceries items={doc.items} /></main>);
}
