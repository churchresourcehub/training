import { NextResponse } from "next/server";
import { updateJson } from "@/lib/store";
import type { DayLog } from "@/lib/types";
// Saves what you tell the hub about a day: feel, note, optional routines, hand-marked sessions.
export async function POST(req: Request) {
  const b = await req.json();
  const date = String(b.date || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ error: "bad date" }, { status: 400 });
  const next = await updateJson<DayLog>(`log/${date}.json`, { date, extras: [], manual: [] }, (cur) => {
    const d: DayLog = { ...cur, extras: cur.extras || [], manual: cur.manual || [] };
    if (b.feel !== undefined) d.feel = Math.max(1, Math.min(5, Number(b.feel) || 3));
    if (b.note !== undefined) d.note = String(b.note).slice(0, 600) || undefined;
    if (b.addExtra) d.extras = [...d.extras, { id: crypto.randomUUID(), kind: String(b.addExtra.kind), name: String(b.addExtra.name).slice(0, 80), min: Math.max(1, Math.min(240, Number(b.addExtra.min) || 15)) }];
    if (b.removeExtra) d.extras = d.extras.filter((x) => x.id !== b.removeExtra);
    if (b.mark) d.manual = b.mark.done ? [...new Set([...d.manual, String(b.mark.sport)])] : d.manual.filter((s) => s !== b.mark.sport);
    return d;
  });
  return NextResponse.json({ ok: true, log: next });
}
