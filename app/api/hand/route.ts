import { NextResponse, after } from "next/server";
import { checkSun } from "@/lib/push";
import { updateJson } from "@/lib/store";
import { myId, pathFor } from "@/lib/people";
import { saveDays } from "@/lib/ingest";
import { today } from "@/lib/dates";
import { sportOfName } from "@/lib/sport";
import type { Metric, Workout, YearDoc } from "@/lib/types";
const DAY = /^\d{4}-\d{2}-\d{2}$/;
// Numbers typed in by hand, for anyone without a watch or a phone sync. A later sync of the same number replaces it.
export async function POST(req: Request) {
  const who = await myId(), b = await req.json().catch(() => ({}));
  if (!DAY.test(b.date || "") || b.date > today()) return NextResponse.json({ error: "Pick a date that isn't in the future." }, { status: 400 });
  const metrics: Record<string, Metric> = {}, workouts: Workout[] = [];
  const num = (v: any, lo: number, hi: number) => { const n = Number(v); return v !== "" && v != null && Number.isFinite(n) && n >= lo && n <= hi ? n : undefined; };
  const put = (k: string, v: number | undefined, unit: string) => { if (v !== undefined) metrics[k] = { value: v, unit }; };
  put("steps", num(b.steps, 1, 150000), "count"); put("weight", num(b.weight, 50, 700), "lb"); put("sleep", num(b.sleep, 0.5, 20), "hr");
  const min = num(b.min, 1, 1000);
  if (min) {
    const name = String(b.workout || "Workout").slice(0, 60), dist = num(b.distance, 0.01, 30000);
    workouts.push({ id: `hand-${crypto.randomUUID()}`, name, start: `${b.date} 12:00:00 +0000`, durationMin: Math.round(min), src: "hand", ...(dist ? { distance: dist, distanceUnit: sportOfName(name) === "Swim" ? "yd" : "mi" } : {}) });
  }
  if (!Object.keys(metrics).length && !workouts.length) return NextResponse.json({ error: "Fill in at least one box." }, { status: 400 });
  await saveDays(who, new Map([[b.date, { metrics, workouts }]]));
  after(() => checkSun(who));
  return NextResponse.json({ ok: true });
}
// Only workouts typed in by hand can be removed. Synced ones would come straight back.
export async function DELETE(req: Request) {
  const who = await myId(), { date, id } = await req.json().catch(() => ({}));
  if (!DAY.test(date || "") || !String(id || "").startsWith("hand-")) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const year = date.slice(0, 4);
  await updateJson<YearDoc>(pathFor(who, `y/${year}.json`), { year, days: {} }, (doc) => { const d = doc.days[date]; if (d) d.workouts = d.workouts.filter((w) => w.id !== id); return doc; });
  return NextResponse.json({ ok: true });
}
