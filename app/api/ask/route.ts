import { NextResponse } from "next/server";
import { me, needAi } from "@/lib/people";
import { loadHistory } from "@/lib/data";
import { buildPack } from "@/lib/ask";
import { today } from "@/lib/dates";
import { claudeJson } from "@/lib/claude";
export const maxDuration = 60;

const SYSTEM = `You answer questions about one person's own training and health record. Everything you know about it is in the data the user message carries. The person asking is the owner.
- Use only that data. Read the answer off the prepared tables when one fits. If you have to work something out from the workout list, do it carefully and say that you worked it out.
- When a question is loose ("biggest day of workload", "best effort"), pick the closest measure the data has, say in a few words which one you used, and mention a second measure only if it gives a different answer.
- If the record cannot answer (splits, laps, power, a date before the record starts), say so plainly and offer the nearest thing it can answer. Never invent a number, a date or a workout.
- Lead with the answer: the number and the date in the first sentence. Then at most a few short lines of context, such as the runners-up. Plain words, talking to "you". No praise, no filler, no medical advice, no em dashes.
- Suspicious rows exist (a run with 4 calories, a pace no one runs). Mention it when your answer leans on one.
In "days", give each day a label of a few words on why it matters. List up to 6 days that the answer names, most important first. Use an empty list when no single day applies.`;

export async function POST(req: Request) {
  const no = needAi(await me()); if (no) return no;
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: "ANTHROPIC_API_KEY is not set in Vercel yet. See Setup." }, { status: 500 });
  const { question } = await req.json().catch(() => ({}));
  const q = String(question || "").trim().slice(0, 300);
  if (q.length < 3) return NextResponse.json({ error: "Type a question first." }, { status: 400 });
  const t = today();
  const days = (await loadHistory()).filter((d) => d.date <= t);
  if (!days.length) return NextResponse.json({ error: "There is no history loaded yet. Load it on Setup first." }, { status: 400 });
  const res = await claudeJson({ system: SYSTEM, content: `${buildPack(days, t)}\n\nQUESTION: ${q}`, maxTokens: 2000, schema: { type: "object", required: ["answer", "days"], properties: {
    answer: { type: "array", items: { type: "string" }, description: "One to three short paragraphs. The first states the answer with its number and date." },
    days: { type: "array", items: { type: "object", required: ["date", "label"], properties: { date: { type: "string", description: "YYYY-MM-DD" }, label: { type: "string" } } } } } } });
  if (!res.data) return NextResponse.json({ error: res.error }, { status: res.status || 502 });
  const p: any = res.data;
  const clean = (s: any) => String(s || "").replace(/\s*\u2014\s*/g, ", ").trim();
  const have = new Set(days.map((d) => d.date));
  return NextResponse.json({
    question: q, answer: (Array.isArray(p.answer) ? p.answer : [p.answer]).map(clean).filter(Boolean),
    // only link days that really exist in the record
    days: (Array.isArray(p.days) ? p.days : []).filter((d: any) => /^\d{4}-\d{2}-\d{2}$/.test(d?.date || "") && have.has(d.date)).slice(0, 6).map((d: any) => ({ date: d.date, label: clean(d.label) })),
  });
}
