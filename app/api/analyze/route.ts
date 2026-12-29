import { NextResponse } from "next/server";
import { dayView } from "@/lib/dayview";
import { writeJson } from "@/lib/store";
import { today, weekdayLong } from "@/lib/dates";
import { sportOf } from "@/lib/plan";
import { sumTotals, FEEL, type DayRead } from "@/lib/types";
import { claudeJson } from "@/lib/claude";
import { mine, me, needAi } from "@/lib/people";
import { loadSettings } from "@/lib/data";
export const maxDuration = 60;

const system = (plan: boolean) => `You read one day from a personal health and training log and explain to its owner what the numbers mean. ${plan ? "The owner is an adult recreational triathlete who is rebuilding fitness after a long layoff, training toward a sprint triathlon and then an Olympic-distance race." : "The owner is an adult working on their general health. Assume nothing about their goals, experience or fitness beyond the data."}
How to read the day:
- Compare the day with the owner's own recent baseline, which is given. Say what is ordinary and what stands out, and by how much.
- Connect things that plausibly go together (short sleep and a higher resting heart rate, a hard session and next-day numbers, food and training). Say "may" when it is a guess.
- One day is weak evidence. Say so when a number is within normal day-to-day wobble, when the data is thin, or when a wearable estimate (calories burned, VO2 max, sleep stages, body fat from a scale) is too noisy to lean on.
- Judge training against the planned session if one is listed, and against the recent load if not.
- You are not a doctor. Do not diagnose or give medical advice. If something looks clearly out of the ordinary for several days running, say plainly that it is worth mentioning to a doctor, once.
How to write:
- Talk to the owner as "you". Plain words. No praise, no pep talk, no filler, no lists of three.
- Never use em dashes. Do not invent any number that is not in the data.
Give a headline (one sentence, under 90 characters, the main thing about this day), a body of 2 to 4 short paragraphs, and "next": one sentence on what to do with this, or an empty string if nothing follows from it.`;

const n = (v: number | undefined, d = 0) => (v == null ? "none" : v.toFixed(d));

export async function POST(req: Request) {
  const no = needAi(await me()); if (no) return no;
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: "ANTHROPIC_API_KEY is not set in Vercel yet. See Setup." }, { status: 500 });
  const { date } = await req.json().catch(() => ({}));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "") || date > today()) return NextResponse.json({ error: "Pick a day that has already happened." }, { status: 400 });
  const v = await dayView(date);
  const food = v.bundle.food?.entries || [];
  if (!v.stats.length && !v.workouts.length && !food.length) return NextResponse.json({ error: "Nothing was recorded on this day, so there is nothing to read." }, { status: 400 });

  const L: string[] = [`Day: ${weekdayLong(date)} ${date}${date === today() ? " (today, still in progress, so totals are partial)" : ""}`];
  L.push("", "Planned sessions:", ...(v.reports.length ? v.reports.map((r) => `- ${r.sport} ${r.min} min. ${r.text} Result: ${r.status}${r.verdict ? `, ${r.verdict}` : ""}`) : ["- none (no plan covers this day, or it was a rest or optional day)"]));
  L.push("", "Workouts recorded:", ...(v.workouts.length ? v.workouts.map((w) => `- ${w.name} (${sportOf(w)}), ${w.durationMin} min${w.distance ? `, ${w.distance} ${w.distanceUnit}` : ""}${w.avgHr ? `, avg HR ${w.avgHr}` : ""}${w.maxHr ? `, max HR ${w.maxHr}` : ""}${w.kcal ? `, ${w.kcal} kcal` : ""}${w.elevFt ? `, ${w.elevFt} ft climbed` : ""}${w.indoor ? ", indoor" : ""}, started ${w.start.slice(11, 16)}`) : ["- none"]));
  L.push("", "Numbers this day (with the owner's baseline):", ...(v.stats.length ? v.stats.map((s) => `- ${s.label}: ${n(s.value, s.digits)} ${s.unit}`.trimEnd()
    + (s.avg30 != null ? `; 30-day average before this ${n(s.avg30, s.digits)}` : "") + (s.prev ? `; previous reading ${n(s.prev.value, s.digits)} on ${s.prev.date}` : "")
    + (s.key === "sleep" && s.extra ? `; deep ${n(s.extra.deep, 1)} h, REM ${n(s.extra.rem, 1)} h, awake ${n(s.extra.awake, 1)} h` : "") + (s.key === "hr" && s.extra ? `; range ${s.extra.min} to ${s.extra.max}` : "")) : ["- none"]));
  const wk = v.before.slice(-7);
  L.push("", "The 7 days before (date: sleep h, resting HR, HRV, steps, training min, weight):", ...(wk.length ? wk.map((d) => `- ${d.date}: ${n(d.metrics.sleep?.value, 1)}, ${n(d.metrics.restingHr?.value)}, ${n(d.metrics.hrv?.value)}, ${n(d.metrics.steps?.value)}, ${d.workouts.filter((w) => sportOf(w) !== "Walk").reduce((a, w) => a + w.durationMin, 0)}, ${n(d.metrics.weight?.value, 1)}`) : ["- no data"]));
  L.push("", `Training load before this day: ${v.load.week} min in the prior 7 days, ${v.load.month} min in the prior 28 days. Last workout before this day: ${v.lastWorkout || "none in the prior 90 days"}.`);
  if (food.length) { const t = sumTotals(food); L.push("", `Food logged: ${Math.round(t.kcal)} kcal, ${Math.round(t.protein)} g protein, ${Math.round(t.carbs)} g carbs, ${Math.round(t.fat)} g fat across ${food.length} entries (photo estimates).`); }
  else L.push("", "Food logged: nothing logged, which usually means it was not tracked, not that nothing was eaten.");
  if (v.bundle.log?.feel || v.bundle.log?.note) L.push("", `Owner's own note: felt ${v.bundle.log.feel ? FEEL[v.bundle.log.feel].toLowerCase() : "unrated"}${v.bundle.log.note ? `. "${v.bundle.log.note}"` : ""}`);
  if ((v.bundle.log?.extras || []).length) L.push(`Optional routines done: ${v.bundle.log!.extras.map((x) => `${x.name} (${x.kind}, ${x.min} min)`).join(", ")}`);

  const res = await claudeJson({ system: system((await loadSettings()).followPlan), content: L.join("\n"), maxTokens: 2000, schema: { type: "object", required: ["headline", "body", "next"], properties: {
    headline: { type: "string", description: "One sentence, under 90 characters, the main thing about this day." }, body: { type: "array", items: { type: "string" }, description: "2 to 4 short paragraphs." },
    next: { type: "string", description: "One sentence on what to do with this, or an empty string." } } } });
  if (!res.data) return NextResponse.json({ error: res.error }, { status: res.status || 502 });
  const p: any = res.data;
  const clean = (s: any) => String(s || "").replace(/\s*\u2014\s*/g, ", ").trim();
  const read: DayRead = { date, at: new Date().toISOString(), headline: clean(p.headline), body: (Array.isArray(p.body) ? p.body : [p.body]).map(clean).filter(Boolean), next: clean(p.next) || undefined };
  if (!read.headline && !read.body.length) return NextResponse.json({ error: "The answer came back empty. Try again." }, { status: 502 });
  await writeJson((await mine())(`ai/${date}.json`), read);
  return NextResponse.json(read);
}
