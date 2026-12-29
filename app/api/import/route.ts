import { NextResponse } from "next/server";
import { ingestPayload } from "@/lib/ingest";
import { myId } from "@/lib/people";
export const maxDuration = 60;
// File upload from the Setup page. Signed-in only (the proxy checks the login cookie).
export async function POST(req: Request) {
  const who = await myId();
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "That wasn't a JSON file." }, { status: 400 }); }
  const w = body?.whole;
  const whole = w && Number.isFinite(+w.points) && /^\d{4}-\d{2}-\d{2}$/.test(w.first || "") && /^\d{4}-\d{2}-\d{2}$/.test(w.last || "") ? { points: +w.points, first: String(w.first), last: String(w.last) } : undefined;
  try {
    const r = await ingestPayload(who, body, "upload", whole);
    return NextResponse.json({ ok: true, ...r });
  } catch (e: any) { return NextResponse.json({ error: `The hub could not save that: ${String(e?.message || e).slice(0, 200)}` }, { status: 500 }); }
}
