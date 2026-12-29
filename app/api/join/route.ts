import { NextResponse } from "next/server";
import { cookieFor, cookieOpts } from "@/lib/auth";
import { readShare } from "@/lib/share";
import { byInvite, changePerson, hashPass, sha } from "@/lib/people";
// Someone opens their invite link and picks their own password. The link works once.
export async function POST(req: Request) {
  const f = await req.formData();
  const code = String(f.get("code") || ""), pw = String(f.get("password") || "").slice(0, 200);
  const go = (to: string) => NextResponse.redirect(new URL(to, req.url), 303);
  const p = await byInvite(code);
  if (!p) return go("/join/expired");
  if (pw.length < 8) return go(`/join/${encodeURIComponent(code)}?e=1`);
  const pass = hashPass(pw), ver = p.ver + 1, hash = sha(code);
  const all = await changePerson(p.id, (x) => (x.invite?.hash !== hash ? x : { ...x, pass, ver, invite: undefined, joined: x.joined || new Date().toISOString().slice(0, 10),
    ...(x.joined ? {} : { share: readShare(Object.fromEntries(f)), sharedAt: new Date().toISOString() }) }));
  if (all.find((x) => x.id === p.id)?.pass !== pass) return go("/join/expired");
  const cookie = await cookieFor(p.id, ver);
  if (!cookie) return go("/login");
  const res = go("/you?welcome=1"); res.cookies.set("hub", cookie, cookieOpts); return res;
}
