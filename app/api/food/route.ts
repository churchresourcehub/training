import { NextResponse } from "next/server";
import { updateJson, putPhoto, deletePhoto } from "@/lib/store";
import { today, nowTime } from "@/lib/dates";
import { claudeJson } from "@/lib/claude";
import type { FoodDoc, FoodEntry, Totals } from "@/lib/types";
export const maxDuration = 60;

const PROMPT = `You are estimating the nutrition of a meal for a food log. Look at the photo (if any) and read the person's note, which overrides what you see (for example "half eaten" or "two servings").
Identify each food, estimate a realistic portion from visual cues (plate size, utensils, hands, packaging), and estimate calories and macros using standard US nutrition data. If a label or menu is visible, use it.
Fill in the reply in this shape:
{"title": "short meal name", "items": [{"name": "", "portion": "e.g. 6 oz / 1 cup", "kcal": 0, "protein": 0, "carbs": 0, "fat": 0, "fiber": 0}], "confidence": "high|medium|low", "caveat": "one short sentence on the biggest uncertainty, usually portion size or hidden oil/sauce"}
Numbers are grams except kcal. Round sensibly. Do not invent foods you can't see or that the note doesn't mention.`;

function totals(items: any[]): Totals {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
  for (const i of items) for (const k of Object.keys(t) as (keyof Totals)[]) t[k] += Number(i[k]) || 0;
  return t;
}

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: "ANTHROPIC_API_KEY is not set in Vercel yet. See Setup." }, { status: 500 });
  const { image, note, date } = await req.json();
  if (!image && !note) return NextResponse.json({ error: "Add a photo or a description." }, { status: 400 });
  const content: any[] = [];
  if (image) content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: String(image).replace(/^data:image\/\w+;base64,/, "") } });
  content.push({ type: "text", text: PROMPT + (note ? `\n\nThe person's note: ${note}` : "\n\nNo note given.") });
  const num = { type: "number" };
  const res = await claudeJson({ content, maxTokens: 2000, schema: { type: "object", required: ["title", "items", "confidence", "caveat"], properties: {
    title: { type: "string" }, confidence: { type: "string", enum: ["high", "medium", "low"] }, caveat: { type: "string" },
    items: { type: "array", items: { type: "object", required: ["name", "portion", "kcal", "protein", "carbs", "fat", "fiber"], properties: { name: { type: "string" }, portion: { type: "string" }, kcal: num, protein: num, carbs: num, fat: num, fiber: num } } } } } });
  if (!res.data) return NextResponse.json({ error: res.error }, { status: res.status || 502 });
  const parsed: any = res.data;
  const items = (parsed.items || []).map((i: any) => ({ name: String(i.name || ""), portion: String(i.portion || ""), kcal: +i.kcal || 0, protein: +i.protein || 0, carbs: +i.carbs || 0, fat: +i.fat || 0, fiber: +i.fiber || 0 }));
  const id = crypto.randomUUID();
  if (image) await putPhoto(id, Buffer.from(String(image).replace(/^data:image\/\w+;base64,/, ""), "base64"));
  const d = /^\d{4}-\d{2}-\d{2}$/.test(date || "") ? date : today();
  const entry: FoodEntry = { id, time: nowTime(), title: String(parsed.title || note || "Meal"), note: note || undefined, items, totals: totals(items), confidence: parsed.confidence, caveat: parsed.caveat, photo: !!image, scale: 1 };
  await updateJson<FoodDoc>(`food/${d}.json`, { date: d, entries: [] }, (cur) => ({ ...cur, entries: [...cur.entries, entry] }));
  return NextResponse.json({ ok: true, entry });
}

// PATCH: change portion scale. DELETE: remove entry.
export async function PATCH(req: Request) {
  const { date, id, scale } = await req.json();
  const s = Math.max(0.1, Math.min(5, Number(scale) || 1));
  await updateJson<FoodDoc>(`food/${date}.json`, { date, entries: [] }, (cur) => ({ ...cur, entries: cur.entries.map((e) => (e.id === id ? { ...e, scale: s } : e)) }));
  return NextResponse.json({ ok: true });
}
export async function DELETE(req: Request) {
  const { date, id } = await req.json();
  await updateJson<FoodDoc>(`food/${date}.json`, { date, entries: [] }, (cur) => ({ ...cur, entries: cur.entries.filter((e) => e.id !== id) }));
  await deletePhoto(id);
  return NextResponse.json({ ok: true });
}
