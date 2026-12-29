import { NextResponse, after } from "next/server";
import { checkSun } from "@/lib/push";
import { updateJson, readJson, putPhoto, deletePhoto } from "@/lib/store";
import { mine, me, needAi } from "@/lib/people";
import { today, nowTime } from "@/lib/dates";
import { claudeJson } from "@/lib/claude";
import type { FoodDoc, FoodEntry, FoodItem, Totals } from "@/lib/types";
export const maxDuration = 60;

const PROMPT = `You are estimating the nutrition of a meal for a food log. Look at the photo (if any) and read the person's note, which overrides what you see (for example "half eaten" or "two servings").
Identify each food, estimate a realistic portion from visual cues (plate size, utensils, hands, packaging), and estimate calories and macros using standard US nutrition data. If a label or menu is visible, use it. For a packaged, branded product you can identify, give the manufacturer's label values for one package or one serving as sold, not a visual estimate.
Fill in the reply in this shape:
{"title": "short meal name", "items": [{"name": "", "portion": "e.g. 6 oz / 1 cup", "known": "", "servings": 1, "kcal": 0, "protein": 0, "carbs": 0, "fat": 0, "fiber": 0}], "confidence": "high|medium|low", "caveat": "one short sentence on the biggest uncertainty, usually portion size or hidden oil/sauce"}
Numbers are grams except kcal. Round sensibly. Do not invent foods you can't see or that the note doesn't mention.`;

// Foods already logged, so the same product gets the same numbers every time instead of a fresh guess.
type Known = FoodItem & { n: number; last: string };
type FoodsDoc = { items: Record<string, Known> };
const keyOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

function knownBlock(foods: FoodsDoc) {
  const list = Object.values(foods.items).sort((a, b) => (a.last < b.last ? 1 : -1)).slice(0, 150);
  if (!list.length) return "";
  return `\n\nFoods this person has logged before, one serving each:\n${list.map((k) => `- ${k.name} (${k.portion})`).join("\n")}
If an item is clearly the same product or dish as one of these, put its name exactly as written above in "known" and the number of those servings in "servings". Otherwise leave "known" empty and set "servings" to 1.`;
}

function totals(items: any[]): Totals {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
  for (const i of items) for (const k of Object.keys(t) as (keyof Totals)[]) t[k] += Number(i[k]) || 0;
  return t;
}

export async function POST(req: Request) {
  const at = await mine(), who = await me();
  const { image, note, date, hand } = await req.json();
  if (hand) { // typed in, with nothing sent anywhere
    const n = (v: any, hi: number) => Math.max(0, Math.min(hi, Math.round(Number(v)) || 0)), title = String(hand.title || "").trim().slice(0, 80); if (!title) return NextResponse.json({ error: "Say what it was." }, { status: 400 });
    const t = { kcal: n(hand.kcal, 10000), protein: n(hand.protein, 1000), carbs: n(hand.carbs, 2000), fat: n(hand.fat, 1000), fiber: 0 }, d = /^\d{4}-\d{2}-\d{2}$/.test(date || "") && date <= today() ? date : today();
    const entry: FoodEntry = { id: crypto.randomUUID(), time: nowTime(), title, items: [{ name: title, portion: "typed in", ...t }], totals: t, photo: false, scale: 1 };
    await updateJson<FoodDoc>(at(`food/${d}.json`), { date: d, entries: [] }, (cur) => ({ ...cur, entries: [...cur.entries, entry] }));
    after(() => checkSun(who.id)); return NextResponse.json({ ok: true, entry });
  }
  const no = needAi(who); if (no) return no;
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: "ANTHROPIC_API_KEY is not set in Vercel yet. See Setup." }, { status: 500 });
  if (!image && !note) return NextResponse.json({ error: "Add a photo or a description." }, { status: 400 });
  const content: any[] = [];
  if (image) content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: String(image).replace(/^data:image\/\w+;base64,/, "") } });
  const foods = (await readJson<FoodsDoc>(at("foods.json"))).data || { items: {} };
  content.push({ type: "text", text: PROMPT + knownBlock(foods) + (note ? `\n\nThe person's note: ${note}` : "\n\nNo note given.") });
  const num = { type: "number" };
  const res = await claudeJson({ content, maxTokens: 2000, schema: { type: "object", required: ["title", "items", "confidence", "caveat"], properties: {
    title: { type: "string" }, confidence: { type: "string", enum: ["high", "medium", "low"] }, caveat: { type: "string" },
    items: { type: "array", items: { type: "object", required: ["name", "portion", "known", "servings", "kcal", "protein", "carbs", "fat", "fiber"], properties: { name: { type: "string" }, portion: { type: "string" }, known: { type: "string" }, servings: num, kcal: num, protein: num, carbs: num, fat: num, fiber: num } } } } } });
  if (!res.data) return NextResponse.json({ error: res.error }, { status: res.status || 502 });
  const parsed: any = res.data;
  const items: FoodItem[] = (parsed.items || []).map((i: any) => {
    const k = i.known ? foods.items[keyOf(String(i.known))] : undefined;
    if (k) {
      const n = Math.max(0.1, Math.min(10, +i.servings || 1)), r = (v: number) => Math.round(v * n * 10) / 10;
      return { name: k.name, portion: n === 1 ? k.portion : `${n} × ${k.portion}`, kcal: r(k.kcal), protein: r(k.protein), carbs: r(k.carbs), fat: r(k.fat), fiber: r(k.fiber || 0) };
    }
    return { name: String(i.name || ""), portion: String(i.portion || ""), kcal: +i.kcal || 0, protein: +i.protein || 0, carbs: +i.carbs || 0, fat: +i.fat || 0, fiber: +i.fiber || 0 };
  });
  // Remember new foods; for ones already known, only note that they came up again. Values are never overwritten by a later guess.
  const stamp = new Date().toISOString();
  await updateJson<FoodsDoc>(at("foods.json"), { items: {} }, (cur) => {
    for (const it of items) {
      const key = keyOf(it.name); if (!key) continue;
      const was = cur.items[key];
      if (!was && note) continue; // a note like "ate half" changes the amount, so it can't stand for one serving
      cur.items[key] = was ? { ...was, n: was.n + 1, last: stamp } : { ...it, n: 1, last: stamp };
    }
    return cur;
  });
  const id = crypto.randomUUID();
  if (image) await putPhoto(at(`photos/${id}.jpg`), Buffer.from(String(image).replace(/^data:image\/\w+;base64,/, ""), "base64"));
  const d = /^\d{4}-\d{2}-\d{2}$/.test(date || "") ? date : today();
  const entry: FoodEntry = { id, time: nowTime(), title: String(parsed.title || note || "Meal"), note: note || undefined, items, totals: totals(items), confidence: parsed.confidence, caveat: parsed.caveat, photo: !!image, scale: 1 };
  await updateJson<FoodDoc>(at(`food/${d}.json`), { date: d, entries: [] }, (cur) => ({ ...cur, entries: [...cur.entries, entry] }));
  after(() => checkSun(who.id));
  return NextResponse.json({ ok: true, entry });
}

// PATCH: change portion scale. DELETE: remove entry.
export async function PATCH(req: Request) {
  const at = await mine();
  const { date, id, scale } = await req.json();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return NextResponse.json({ error: "bad date" }, { status: 400 });
  const s = Math.max(0.1, Math.min(5, Number(scale) || 1));
  await updateJson<FoodDoc>(at(`food/${date}.json`), { date, entries: [] }, (cur) => ({ ...cur, entries: cur.entries.map((e) => (e.id === id ? { ...e, scale: s } : e)) }));
  return NextResponse.json({ ok: true });
}
export async function DELETE(req: Request) {
  const at = await mine();
  const { date, id } = await req.json();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "") || !/^[a-z0-9-]+$/i.test(id || "")) return NextResponse.json({ error: "bad request" }, { status: 400 });
  let gone: FoodEntry | undefined;
  await updateJson<FoodDoc>(at(`food/${date}.json`), { date, entries: [] }, (cur) => { gone = cur.entries.find((e) => e.id === id); return { ...cur, entries: cur.entries.filter((e) => e.id !== id) }; });
  // A deleted meal no longer counts toward a remembered food, and a food only that meal taught is forgotten, so a bad first guess can be retried.
  if (gone) await updateJson<FoodsDoc>(at("foods.json"), { items: {} }, (cur) => {
    for (const it of gone!.items) { const k = keyOf(it.name), was = cur.items[k]; if (!was) continue; if (was.n <= 1) delete cur.items[k]; else cur.items[k] = { ...was, n: was.n - 1 }; }
    return cur;
  });
  await deletePhoto(at(`photos/${id}.jpg`));
  return NextResponse.json({ ok: true });
}
