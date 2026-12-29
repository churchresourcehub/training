// Sign-in cookies. The person who runs the app signs in with PASSWORD from Vercel. Everyone else has a signed cookie naming their account.
// This file is used by the proxy too, so it only checks signatures. Whether an account still exists is checked in people.ts.
export const OWNER = "owner";
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
export async function tokenFor(pw: string) { return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("hub:" + pw))); }

// Signed with both Vercel secrets, so changing either one signs everyone else out.
async function mac(text: string): Promise<string | null> {
  const a = process.env.PASSWORD, b = process.env.INGEST_TOKEN;
  if (!a || !b) return null;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(`monday:${a}:${b}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text)));
}
export async function cookieFor(id: string, ver: number) { const m = await mac(`${id}.${ver}`); return m ? `${id}.${ver}.${m}` : null; }
function same(a: string, b: string) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

export async function readCookie(v: string | undefined): Promise<{ id: string; ver: number } | null> {
  if (!v) return null;
  const pw = process.env.PASSWORD;
  if (pw && same(v, await tokenFor(pw))) return { id: OWNER, ver: 0 };
  const m = /^([a-z0-9]{6,20})\.(\d+)\.([0-9a-f]{64})$/.exec(v);
  if (!m) return null;
  const want = await mac(`${m[1]}.${m[2]}`);
  return want && same(want, m[3]) ? { id: m[1], ver: +m[2] } : null;
}
// Local previews skip sign-in unless HUB_AUTH=1. Never active in a production build.
export const OPEN = process.env.NODE_ENV !== "production" && (process.env.HUB_DEMO === "1" || !!process.env.HUB_LOCAL_DIR) && process.env.HUB_AUTH !== "1";
export const cookieOpts = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 24 * 365 };
