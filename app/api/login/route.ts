import { NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "crypto";
import { tokenFor, cookieFor, cookieOpts, OWNER } from "@/lib/auth";
import { loadPeople, checkPass, cleanName, sameName } from "@/lib/people";
const h = (s: string) => createHash("sha256").update(s).digest();
// Slows down guessing. Kept in memory, so it is a speed bump and not a lock.
const tries = new Map<string, { n: number; until: number }>();

export async function POST(req: Request) {
  const form = await req.formData();
  const pw = String(form.get("password") || "").slice(0, 200), name = cleanName(form.get("name"));
  const real = process.env.PASSWORD;
  const go = (to: string) => NextResponse.redirect(new URL(to, req.url), 303);
  const who = `${(req.headers.get("x-forwarded-for") || "").split(",")[0].trim()}|${name.toLowerCase()}`;
  const t = tries.get(who);
  if (t && t.until > Date.now() && t.n >= 8) return go("/login?e=2");
  if (real && timingSafeEqual(h(pw), h(real))) {
    tries.delete(who); const res = go("/"); res.cookies.set("hub", await tokenFor(real), cookieOpts); return res;
  }
  if (name && pw) {
    const p = (await loadPeople()).find((x) => x.id !== OWNER && x.pass && sameName(x.name, name));
    const cookie = p && checkPass(pw, p.pass) ? await cookieFor(p.id, p.ver) : null;
    if (cookie) { tries.delete(who); const res = go("/"); res.cookies.set("hub", cookie, cookieOpts); return res; }
  }
  if (tries.size > 500) tries.clear();
  tries.set(who, { n: (t && t.until > Date.now() ? t.n : 0) + 1, until: Date.now() + 10 * 60000 });
  await new Promise((r) => setTimeout(r, 600));
  return go("/login?e=1");
}
