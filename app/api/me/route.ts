import { APP } from "@/lib/brand";
import { NextResponse, after } from "next/server";
import { readShare, readGoals } from "@/lib/share";
import { checkSun, okEndpoint, okKeys, pushTo, type Sub } from "@/lib/push";
import { updateJson } from "@/lib/store";
import { erase } from "@/lib/erase";
import { cookieFor, cookieOpts, OWNER } from "@/lib/auth";
import { me, loadPeople, changePerson, checkPass, hashPass, cleanName, sameName, newSyncKey, pathFor } from "@/lib/people";
const bad = (error: string) => NextResponse.json({ error }, { status: 400 });
export async function POST(req: Request) {
  const p = await me(), b = await req.json().catch(() => ({}));
  if (b.name !== undefined) {
    const name = cleanName(b.name); if (!name) return bad("Type a name.");
    if ((await loadPeople()).some((x) => x.id !== p.id && sameName(x.name, name))) return bad("Someone already uses that name.");
    await changePerson(p.id, (x) => ({ ...x, name }));
  }
  if (b.share) { const share = readShare(b.share), sharedAt = new Date().toISOString(); await changePerson(p.id, (x) => ({ ...x, share, sharedAt })); }
  if (b.goals) { const goals = readGoals(b.goals); if (!goals) return bad("Keep at least one goal above zero."); await changePerson(p.id, (x) => ({ ...x, goals })); after(() => checkSun(p.id)); }
  if (b.ai !== undefined) await changePerson(p.id, (x) => ({ ...x, ai: b.ai === true ? x.ai || new Date().toISOString() : undefined }));
  if (b.alert) {
    const id = String(b.alert.id), on = b.alert.on === true; if (on && !(await loadPeople()).some((x) => x.id === id && x.id !== p.id && x.joined)) return bad("That person isn't here.");
    await changePerson(p.id, (x) => ({ ...x, alerts: on ? [...new Set([...(x.alerts || []), id])] : (x.alerts || []).filter((a) => a !== id) }));
  }
  if (b.device) { // this phone or browser, for alerts
    const d = b.device, endpoint = String(d.endpoint || ""), file = pathFor(p.id, "push.json");
    if (d.off) await updateJson<{ subs: Sub[] }>(file, { subs: [] }, (c) => ({ subs: c.subs.filter((s) => s.endpoint !== endpoint) }));
    else {
      if (!okEndpoint(endpoint) || !okKeys(String(d.p256dh || ""), String(d.auth || ""))) return bad("This browser's alerts aren't supported.");
      await updateJson<{ subs: Sub[] }>(file, { subs: [] }, (c) => ({ subs: [...c.subs.filter((s) => s.endpoint !== endpoint), { endpoint, p256dh: String(d.p256dh), auth: String(d.auth), ver: p.ver, at: new Date().toISOString() }].slice(-6) }));
      if (d.test) return NextResponse.json({ ok: true, sent: await pushTo(p, "Alerts are on", "You'll hear when a friend you picked has a full sun.", "/challenges") });
    }
  }
  if (b.erase) {
    if (p.id === OWNER) return bad(`The account that runs ${APP} can't be deleted from here, because everyone else's depends on it.`);
    if (!checkPass(String(b.erase.password || ""), p.pass)) return bad("That password didn't match.");
    await erase(p.id); const res = NextResponse.json({ ok: true, gone: true }); res.cookies.delete("hub"); return res;
  }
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
