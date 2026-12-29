import { NextResponse } from "next/server";
import { updateJson } from "@/lib/store";
import { me } from "@/lib/people";
import { OWNER } from "@/lib/auth";
import { CH_FILE, type ChallengeDoc, type Kind } from "@/lib/challenge";
const bad = (error: string) => NextResponse.json({ error }, { status: 400 });
const DAY = /^\d{4}-\d{2}-\d{2}$/;
export async function POST(req: Request) {
  const p = await me(), b = await req.json().catch(() => ({}));
  if (b.op === "add") {
    const title = String(b.title || "").trim().slice(0, 60), target = Math.round(Number(b.target)), kind = b.kind as Kind;
    if (!title) return bad("Give it a name.");
    if (!["steps", "days", "workouts", "minutes"].includes(kind)) return bad("Pick what to count.");
    if (!(target > 0 && target <= 1e8)) return bad("Set a goal above zero.");
    if (!DAY.test(b.start || "") || !DAY.test(b.end || "") || b.end < b.start) return bad("The end date has to come after the start.");
    if (Date.parse(b.end) - Date.parse(b.start) > 366 * 86400000) return bad("Keep it to a year or less.");
    const daily = kind === "days" ? Math.max(100, Math.min(100000, Math.round(Number(b.daily)) || 8000)) : undefined;
    const days = Math.round((Date.parse(b.end) - Date.parse(b.start)) / 86400000) + 1;
    if (kind === "days" && !b.together && target > days) return bad(`There are only ${days} days between those dates.`);
    await updateJson<ChallengeDoc>(CH_FILE, { items: [] }, (d) => ({ items: [...d.items, { id: crypto.randomUUID(), title, kind, target, daily, together: !!b.together, start: b.start, end: b.end, by: p.id, joined: [p.id] }].slice(-100) }));
    return NextResponse.json({ ok: true });
  }
  if (b.op === "join" || b.op === "leave") { await updateJson<ChallengeDoc>(CH_FILE, { items: [] }, (d) => ({ items: d.items.map((c) => (c.id !== b.id ? c : { ...c, joined: b.op === "join" ? [...new Set([...c.joined, p.id])] : c.joined.filter((x) => x !== p.id) })) })); return NextResponse.json({ ok: true }); }
  if (b.op === "remove") { await updateJson<ChallengeDoc>(CH_FILE, { items: [] }, (d) => ({ items: d.items.filter((c) => c.id !== b.id || (c.by !== p.id && p.id !== OWNER)) })); return NextResponse.json({ ok: true }); }
  return bad("Unknown request.");
}
