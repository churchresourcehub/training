import { APP } from "@/lib/brand";
import { NextResponse, after } from "next/server";
import { checkSun } from "@/lib/push";
import { writeJson } from "@/lib/store";
import { ingestPayload } from "@/lib/ingest";
import { bySyncKey, pathFor } from "@/lib/people";
import { OWNER } from "@/lib/auth";
export const maxDuration = 60;

// Notes for Setup: when the phone last knocked, and why it was turned away if it was. At most one of each a minute per person.
const last: Record<string, number> = {};
async function note(who: string, file: string, data: object) {
  const k = `${who}/${file}`;
  if (Date.now() - (last[k] || 0) < 60000) return;
  last[k] = Date.now();
  try { await writeJson(pathFor(who, `raw/${file}.json`), { at: new Date().toISOString(), ...data }); } catch {}
}

// Opening this address in a browser confirms the URL is right.
export async function GET() {
  return new Response(`The ${APP} sync address is working. Health Auto Export sends data here.`, { headers: { "content-type": "text/plain" } });
}

export async function POST(req: Request) {
  const tok = process.env.INGEST_TOKEN;
  const auth = (req.headers.get("authorization") || "").trim();
  // The key says whose phone this is. The first person's phone uses INGEST_TOKEN; everyone else has a key made on their Sync page.
  const member = tok && auth === `Bearer ${tok.trim()}` ? null : await bySyncKey(auth.replace(/^Bearer\s+/, ""));
  if (!member && auth.startsWith("Bearer mon_")) return NextResponse.json({ error: "unauthorized" }, { status: 401 }); // a phone whose person has been removed
  const who = member?.id || OWNER, ok = member ? member.ok && /^Bearer /.test(auth) : !!tok && auth === `Bearer ${tok.trim()}`;
  await note(who, "knock", { bytes: Number(req.headers.get("content-length")) || 0 });
  if (!ok) {
    await note(who, "rejected", { reason: !auth ? "No Authorization header was sent." : !/^Bearer /.test(auth) ? "The Authorization value has to start with the word Bearer and a space." : member ? "That sync key has been replaced by a newer one." : "The token after Bearer doesn't match INGEST_TOKEN in Vercel." });
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  let body: any;
  try { body = await req.json(); } catch {
    await note(who, "rejected", { reason: "The export wasn't JSON. Set Export Format to JSON." });
    return NextResponse.json({ error: "Body must be JSON. Set Export Format to JSON in Health Auto Export." }, { status: 400 });
  }
  try {
    const r = await ingestPayload(who, body, "phone");
    after(() => checkSun(who));
    return NextResponse.json({ ok: true, ...r });
  } catch (e: any) {
    last[`${who}/rejected`] = 0; // always record a failure, even inside the one-a-minute window
    await note(who, "rejected", { reason: `The hub hit an error while saving: ${String(e?.message || e).slice(0, 200)}` });
    return NextResponse.json({ error: "The hub could not save this export." }, { status: 500 });
  }
}
