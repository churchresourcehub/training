import { NextResponse } from "next/server";
import { ingestPayload } from "@/lib/ingest";
export const maxDuration = 60;
// File upload from the Setup page. Signed-in only (the proxy checks the login cookie).
export async function POST(req: Request) {
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "That wasn't a JSON file." }, { status: 400 }); }
  const r = await ingestPayload(body, "upload");
  return NextResponse.json({ ok: true, ...r });
}
