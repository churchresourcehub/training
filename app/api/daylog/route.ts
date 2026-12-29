import { NextResponse, after } from "next/server";
import { checkSun } from "@/lib/push";
import { updateJson } from "@/lib/store";
import { mine, myId } from "@/lib/people";
import { SESSIONS } from "@/lib/plan";
import type { DayLog, MovesDoc } from "@/lib/types";
// Saves what you tell the hub about a day: feel, note, optional routines, hand-marked sessions.
export async function POST(req: Request) {
  const at = await mine();
  const b = await req.json();
  const date = String(b.date || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ error: "bad date" }, { status: 400 });
  const next = await updateJson<DayLog>(at(`log/${date}.json`), { date, extras: [], manual: [] }, (cur) => {
    const d: DayLog = { ...cur, extras: cur.extras || [], manual: cur.manual || [] };
    if (b.feel !== undefined) d.feel = Math.max(1, Math.min(5, Number(b.feel) || 3));
    if (b.note !== undefined) d.note = String(b.note).slice(0, 600) || undefined;
    if (b.addExtra) d.extras = [...d.extras, { id: crypto.randomUUID(), kind: String(b.addExtra.kind), name: String(b.addExtra.name).slice(0, 80), min: Math.max(1, Math.min(240, Number(b.addExtra.min) || 15)) }];
    if (b.removeExtra) d.extras = d.extras.filter((x) => x.id !== b.removeExtra);
    if (b.mark) d.manual = b.mark.done ? [...new Set([...d.manual, String(b.mark.sport)])] : d.manual.filter((s) => s !== b.mark.sport);
    return d;
  });
  // Challenges count routines and hand-marked sessions too. One small file per person saves it from opening a year of day logs.
  if (b.addExtra || b.removeExtra || b.mark) {
    const mins = [...next.extras.map((x) => x.min), ...next.manual.map((s) => SESSIONS.find((x) => x.date === date && x.sport === s)?.min || 0)].filter((m) => m > 0);
    await updateJson<MovesDoc>(at("moves.json"), { days: {} }, (cur) => { if (mins.length) cur.days[date] = { n: mins.length, min: mins.reduce((a, x) => a + x, 0) }; else delete cur.days[date]; return cur; });
    const who = await myId(); after(() => checkSun(who));
  }
  return NextResponse.json({ ok: true, log: next });
}
