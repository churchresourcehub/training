import { createECDH, createCipheriv, createHmac, createPrivateKey, generateKeyPairSync, randomBytes, sign } from "crypto";
import { readJson, updateJson } from "./store";
import { loadPeople, nameOf, pathFor, type Person } from "./people";
import { sunOf } from "./sun";
import { today } from "./dates";

// Web push to phones and browsers, written against RFC 8291 (encryption) and RFC 8292 (who is sending) so it needs no extra package.
export type Sub = { endpoint: string; p256dh: string; auth: string; ver: number; at: string };
type SubDoc = { subs: Sub[] };
type Keys = { pub: string; jwk: any };
const KEYS = "push/keys.json", b64 = (b: Buffer) => b.toString("base64url"), un = (s: string) => Buffer.from(s, "base64url");

// The sending key is made once and kept in private storage, so there is nothing to set up in Vercel.
export async function pushKeys(): Promise<Keys> {
  const have = (await readJson<Partial<Keys>>(KEYS)).data; if (have?.pub) return have as Keys;
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" }), jwk = privateKey.export({ format: "jwk" });
  const mine: Keys = { pub: b64(Buffer.concat([Buffer.from([4]), un(jwk.x!), un(jwk.y!)])), jwk };
  await updateJson<Partial<Keys>>(KEYS, {}, (cur) => (cur.pub ? cur : mine));
  return (await readJson<Keys>(KEYS)).data!;
}

// Browsers hand over the address to send to, so only the real push services are accepted. Otherwise anyone could aim this server at any address.
const HOSTS = [/(^|\.)push\.apple\.com$/, /^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/];
export function okEndpoint(s: string) {
  if (process.env.NODE_ENV !== "production" && process.env.HUB_PUSH_TEST && s.startsWith(process.env.HUB_PUSH_TEST)) return true;
  try { const u = new URL(s); return u.protocol === "https:" && !u.port && !u.username && s.length < 1000 && HOSTS.some((h) => h.test(u.hostname)); } catch { return false; }
}
export const okKeys = (p: string, a: string) => { try { const k = un(p); return k.length === 65 && k[0] === 4 && un(a).length === 16; } catch { return false; } };

const hmac = (key: Buffer, data: Buffer) => createHmac("sha256", key).update(data).digest();
export function seal(text: string, sub: { p256dh: string; auth: string }) {
  const dh = createECDH("prime256v1"), pub = dh.generateKeys(), theirs = un(sub.p256dh), salt = randomBytes(16);
  const ikm = hmac(hmac(un(sub.auth), dh.computeSecret(theirs)), Buffer.concat([Buffer.from("WebPush: info\0"), theirs, pub, Buffer.from([1])]));
  const prk = hmac(salt, ikm), key = hmac(prk, Buffer.from("Content-Encoding: aes128gcm\0\x01")).subarray(0, 16), nonce = hmac(prk, Buffer.from("Content-Encoding: nonce\0\x01")).subarray(0, 12);
  const c = createCipheriv("aes-128-gcm", key, nonce), body = Buffer.concat([c.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const size = Buffer.alloc(4); size.writeUInt32BE(4096);
  return Buffer.concat([salt, size, Buffer.from([pub.length]), pub, body]);
}
async function send(sub: Sub, text: string, keys: Keys): Promise<number> {
  const part = (o: object) => b64(Buffer.from(JSON.stringify(o))), site = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://example.com";
  const head = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud: new URL(sub.endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: site })}`;
  const jwt = `${head}.${b64(sign("sha256", Buffer.from(head), { key: createPrivateKey({ key: keys.jwk, format: "jwk" }), dsaEncoding: "ieee-p1363" }))}`;
  try {
    const r = await fetch(sub.endpoint, { method: "POST", redirect: "manual", signal: AbortSignal.timeout(8000), body: new Uint8Array(seal(text, sub)),
      headers: { authorization: `vapid t=${jwt}, k=${keys.pub}`, "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: "43200", urgency: "normal" } });
    return r.status;
  } catch { return 0; }
}
export async function pushTo(p: Person, title: string, body: string, url: string): Promise<number> {
  const file = pathFor(p.id, "push.json"), subs = ((await readJson<SubDoc>(file)).data?.subs || []).filter((s) => s.ver === p.ver && okEndpoint(s.endpoint));
  if (!subs.length) return 0;
  const keys = await pushKeys(), got = await Promise.all(subs.map((s) => send(s, JSON.stringify({ title, body, url }), keys)));
  const dead = subs.filter((_, i) => got[i] === 404 || got[i] === 410).map((s) => s.endpoint);
  if (dead.length) await updateJson<SubDoc>(file, { subs: [] }, (d) => ({ subs: d.subs.filter((s) => !dead.includes(s.endpoint)) }));
  return got.filter((c) => c >= 200 && c < 300).length;
}

// Runs after anything that could finish someone's day. Says so once a day at most, and only if every goal behind it is shared.
export async function checkSun(id: string) {
  try {
    const all = await loadPeople(), p = all.find((x) => x.id === id && x.joined), t = today(); if (!p) return;
    const fans = all.filter((x) => x.id !== id && x.joined && x.alerts?.includes(id)); if (!fans.length) return;
    const mark = pathFor(id, "sun.json"); if ((await readJson<{ last?: string }>(mark)).data?.last === t) return;
    if (!(await sunOf(p, t, "friend")).full) return;
    let first = false;
    await updateJson<{ last?: string }>(mark, {}, (d) => { first = d.last !== t; return { last: t }; });
    if (first) await Promise.all(fans.map((f) => pushTo(f, "Full sun", `${nameOf(p)} met every goal today.`, `/friends/${id}`)));
  } catch (e) { console.error("sun check failed", String((e as any)?.message || e).slice(0, 200)); }
}
