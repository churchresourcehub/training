import { NextResponse, after } from "next/server";
import { checkSun } from "@/lib/push";
import { updateJson } from "@/lib/store";
import { kitchen, loadRecipes } from "@/lib/kitchen";
import { mondayOf, today, nowTime } from "@/lib/dates";
import { mine } from "@/lib/people";
import { SLOTS, type WeekPlan } from "@/lib/cook";
import type { FoodDoc, FoodEntry } from "@/lib/types";
const DAY = /^\d{4}-\d{2}-\d{2}$/, bad = (error: string) => NextResponse.json({ error }, { status: 400 });
export async function POST(req: Request) {
  const k = await kitchen(), b = await req.json().catch(() => ({})), date = String(b.date || "");
  if (!DAY.test(date) || Number.isNaN(Date.parse(date))) return bad("bad date");
  if (b.op === "ate") { // a serving of a recipe goes into this person's own food log, with the recipe's numbers
    const r = (await loadRecipes()).find((x) => x.id === b.recipe), n = Math.max(0.25, Math.min(10, Number(b.servings) || 1));
    if (!r?.per) return bad("This recipe has no nutrition numbers yet. Edit it to add them.");
    if (date > today()) return bad("That day hasn't happened yet.");
    const v = (x: number) => Math.round(x * n * 10) / 10, totals = { kcal: v(r.per.kcal), protein: v(r.per.protein), carbs: v(r.per.carbs), fat: v(r.per.fat), fiber: v(r.per.fiber || 0) };
    const entry: FoodEntry = { id: crypto.randomUUID(), time: nowTime(), title: r.title, items: [{ name: r.title, portion: n === 1 ? "1 serving" : `${n} servings`, ...totals }], totals, caveat: "Taken from the recipe card.", photo: false, scale: 1 };
    await updateJson<FoodDoc>((await mine())(`food/${date}.json`), { date, entries: [] }, (cur) => ({ ...cur, entries: [...cur.entries, entry] }));
    after(() => checkSun(k.p.id));
    return NextResponse.json({ ok: true });
  }
  if (b.op !== "add" && b.op !== "remove" && b.op !== "serves") return bad("Unknown request.");
  const recipe = b.op === "add" && b.recipe ? (await loadRecipes()).find((x) => x.id === b.recipe) : undefined, text = recipe?.title || String(b.text || "").trim().slice(0, 80);
  if (b.op === "add" && (!text || !SLOTS.includes(b.slot))) return bad("Pick a recipe or type a meal.");
  const serves = Math.max(1, Math.min(50, Math.round(Number(b.serves)) || recipe?.serves || 1));
  await updateJson<WeekPlan>(k.week(mondayOf(date)), { days: {} }, (cur) => {
    const list = cur.days[date] || [];
    cur.days[date] = b.op === "add" ? [...list, { id: crypto.randomUUID(), slot: b.slot, recipe: recipe?.id, text, serves }].slice(0, 20) : b.op === "remove" ? list.filter((x) => x.id !== b.id) : list.map((x) => (x.id === b.id ? { ...x, serves } : x));
    return cur;
  });
  return NextResponse.json({ ok: true });
}
