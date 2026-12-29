import { NextResponse } from "next/server";
import { cookieFor, cookieOpts, OWNER } from "@/lib/auth";
import { me, loadPeople, changePerson, checkPass, hashPass, cleanName, sameName, newSyncKey } from "@/lib/people";
const bad = (error: string) => NextResponse.json({ error }, { status: 400 });
export async function POST(req: Request) {
  const p = await me(), b = await req.json().catch(() => ({}));
  if (b.name !== undefined) {
    const name = cleanName(b.name); if (!name) return bad("Type a name.");
    if ((await loadPeople()).some((x) => x.id !== p.id && sameName(x.name, name))) return bad("Someone already uses that name.");
    await changePerson(p.id, (x) => ({ ...x, name }));
  }
  if (b.share) await changePerson(p.id, (x) => ({ ...x, share: { steps: typeof b.share.steps === "boolean" ? b.share.steps : x.share.steps, workouts: typeof b.share.workouts === "boolean" ? b.share.workouts : x.share.workouts } }));
  if (b.syncKey) {
    if (p.id === OWNER) return bad("Your phone uses the INGEST_TOKEN from Vercel.");
    const { key, sync } = newSyncKey(p.id); await changePerson(p.id, (x) => ({ ...x, sync }));
    return NextResponse.json({ ok: true, key });
  }
  if (b.password) {
    if (p.id === OWNER) return bad("Your password is changed in Vercel.");
    if (!checkPass(String(b.old || ""), p.pass)) return bad("The current password didn't match.");
    const pw = String(b.password).slice(0, 200); if (pw.length < 8) return bad("Use at least 8 characters.");
    const pass = hashPass(pw), ver = p.ver + 1; await changePerson(p.id, (x) => ({ ...x, pass, ver }));
    const res = NextResponse.json({ ok: true }), c = await cookieFor(p.id, ver); if (c) res.cookies.set("hub", c, cookieOpts); return res;
  }
  return NextResponse.json({ ok: true });
}
