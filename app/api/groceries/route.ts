import { NextResponse } from "next/server";
import { updateJson } from "@/lib/store";
import { kitchen, loadRecipes, loadWeek } from "@/lib/kitchen";
import { mondayOf, today } from "@/lib/dates";
import { buildGroceries, aisleOf, type GroceryDoc } from "@/lib/cook";
const bad = (error: string) => NextResponse.json({ error }, { status: 400 });
export async function POST(req: Request) {
  const k = await kitchen(), b = await req.json().catch(() => ({})), save = (fn: (d: GroceryDoc) => GroceryDoc) => updateJson<GroceryDoc>(k.list, { items: [] }, fn);
  if (b.op === "build") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.week || "") || mondayOf(b.week) !== b.week) return bad("bad week");
    const t = today(), [days, recipes] = await Promise.all([loadWeek(k.week(b.week)), loadRecipes()]);
    const made = buildGroceries(Object.entries(days).filter(([d]) => d >= t).flatMap(([, m]) => m), recipes);
    if (!made.length) return bad("There are no recipes planned from today on. Add some to the week first.");
    // Replaces what the last plan put here. Things typed in stay, and an item already ticked stays ticked if its amount hasn't changed.
    await save((d) => ({ week: b.week, items: [...d.items.filter((i) => !i.plan), ...made.map((m) => ({ ...m, done: !!d.items.find((i) => i.id === m.id && i.text === m.text && d.week === b.week)?.done }))] }));
  } else if (b.op === "add") {
    const text = String(b.text || "").trim().slice(0, 100); if (!text) return bad("Type an item.");
    await save((d) => ({ ...d, items: [...d.items, { id: crypto.randomUUID(), text, aisle: aisleOf(text), done: false }].slice(-400) }));
  } else if (b.op === "tick") await save((d) => ({ ...d, items: d.items.map((i) => (i.id === b.id ? { ...i, done: !!b.done } : i)) }));
  else if (b.op === "remove") await save((d) => ({ ...d, items: d.items.filter((i) => i.id !== b.id) }));
  else if (b.op === "clear") await save((d) => ({ ...d, items: d.items.filter((i) => !i.done) }));
  else return bad("Unknown request.");
  return NextResponse.json({ ok: true });
}
