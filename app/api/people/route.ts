import { APP } from "@/lib/brand";
import { NextResponse } from "next/server";
import { OWNER } from "@/lib/auth";
import { erase } from "@/lib/erase";
import { myId, loadPeople, changePeople, changePerson, addPerson, cleanName, sameName, newId, newInvite } from "@/lib/people";
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
// Adding and removing people. Only the person who runs the app can do this.
export async function POST(req: Request) {
  if ((await myId()) !== OWNER) return bad(`Only the person who runs ${APP} can do that.`, 403);
  const b = await req.json().catch(() => ({})), all = await loadPeople(), kitchens = new Set(all.map((p) => p.kitchen));
  if (b.op === "add") {
    const name = cleanName(b.name); if (!name) return bad("Type a name.");
    if (all.some((p) => sameName(p.name, name))) return bad("Someone already uses that name.");
    if (all.length >= 20) return bad("Twenty people is the limit.");
    const { code, invite } = newInvite(), id = newId(), kitchen = kitchens.has(b.kitchen) ? String(b.kitchen) : "own";
    await changePeople((cur) => addPerson(cur, id, name, kitchen, invite));
    return NextResponse.json({ ok: true, link: new URL(`/join/${code}`, req.url).toString() });
  }
  const p = all.find((x) => x.id === b.id && x.id !== OWNER); if (!p) return bad("That person isn't on the list.");
  if (b.op === "link") { const { code, invite } = newInvite(); await changePerson(p.id, (x) => ({ ...x, invite })); return NextResponse.json({ ok: true, link: new URL(`/join/${code}`, req.url).toString() }); }
  if (b.op === "kitchen") { const k = b.kitchen === "own" ? p.id : String(b.kitchen); if (k !== p.id && !kitchens.has(k)) return bad("That kitchen isn't on the list."); await changePerson(p.id, (x) => ({ ...x, kitchen: k })); return NextResponse.json({ ok: true }); }
  if (b.op === "remove") { await erase(p.id); return NextResponse.json({ ok: true }); }
  return bad("Unknown request.");
}
