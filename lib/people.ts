import { APP } from "@/lib/brand";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes, scryptSync, timingSafeEqual, createHash } from "crypto";
import { readJson, updateJson } from "./store";
import { OWNER, OPEN, readCookie } from "./auth";
import { DEMO } from "./demo";
import type { Share, Goals } from "./share";

// Who uses the app. Names live here, in private storage, and never in the code.
export type Person = { id: string; name: string; color: string; kitchen: string; share: Partial<Share>; ver: number;
  sharedAt?: string; // when they last saved the sharing switches
  goals?: Partial<Goals>; alerts?: string[]; // whose full suns they want to hear about
  ai?: string; // when they agreed to have things read by Claude
 
  joined?: string; pass?: string; invite?: { hash: string; until: string }; sync?: { hash: string; at: string } };
type Doc = { people: Person[] };
const FILE = "people.json";
const COLORS = ["#74e3a0", "#ffc533", "#35c6f4", "#ff6a5c", "#a79bff", "#ff9ecb", "#9fe870", "#f2a65a"];
const owner = (): Person => ({ id: OWNER, name: "", color: COLORS[0], kitchen: "home", share: { steps: true, workouts: true }, ver: 0, joined: "2026-12-29" });
const fix = (d: Doc | null): Person[] => { const p = d?.people || []; return p.some((x) => x.id === OWNER) ? p : [owner(), ...p]; };

export const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const secret = (n = 24) => randomBytes(n).toString("base64url");
export function hashPass(pw: string) { const salt = randomBytes(16); return `${salt.toString("hex")}:${scryptSync(pw, salt, 64).toString("hex")}`; }
export function checkPass(pw: string, stored?: string) {
  const [s, h] = (stored || "").split(":"); if (!s || !h) return false;
  const want = Buffer.from(h, "hex"), got = scryptSync(pw, Buffer.from(s, "hex"), 64);
  return want.length === got.length && timingSafeEqual(want, got);
}

export async function loadPeople(): Promise<Person[]> { return DEMO ? [owner()] : fix((await readJson<Doc>(FILE)).data); }
export async function changePeople(fn: (p: Person[]) => Person[]) { cache = null; const d = await updateJson<Doc>(FILE, { people: [] }, (cur) => ({ people: fn(fix(cur)) })); cache = null; return d.people; }
export const changePerson = (id: string, fn: (p: Person) => Person) => changePeople((all) => all.map((p) => (p.id === id ? fn(p) : p)));

// A page makes many reads at once, so the list is kept for one second rather than fetched for each. Longer would let a removed person linger.
let cache: { at: number; p: Promise<Person[]> } | null = null;
function people() {
  if (!cache || Date.now() - cache.at > 1000) { const p = loadPeople(); cache = { at: Date.now(), p }; p.catch(() => { cache = null; }); }
  return cache.p;
}

// Nothing is sent to Claude for someone who hasn't said yes to it. Every route that uses Claude asks here first.
export const needAi = (p: Person) => (p.ai ? null : Response.json({ error: `${APP} needs your OK before it sends anything to Claude. You can give it on the You page.`, needAi: true }, { status: 403 }));

// The signed-in person's id, or a trip to the login page. Everything personal goes through this.
export async function myId(): Promise<string> {
  const c = await readCookie((await cookies()).get("hub")?.value);
  if (c?.id === OWNER || (!c && OPEN)) return OWNER;
  if (c) {
    const ok = (all: Person[]) => all.some((x) => x.id === c.id && x.pass && x.ver === c.ver);
    if (ok(await people())) return c.id;
    cache = null; // someone who joined or changed their password a moment ago isn't in the kept copy yet
    if (ok(await people())) return c.id;
  }
  redirect("/login");
}
export async function me(): Promise<Person> { const id = await myId(); return (await people()).find((p) => p.id === id) || owner(); }

// Where a person's files live. The first person's files were here before there were accounts, so they stay at the top level.
export const pathFor = (id: string, p: string) => (id === OWNER ? p : `u/${id}/${p}`);
export async function mine() { const id = await myId(); return (p: string) => pathFor(id, p); }

// Bright on black, a little deeper on white, so a person's bar reads in both looks.
export const shade = (hex: string) => `light-dark(color-mix(in srgb, ${hex} 84%, #000), ${hex})`;
export const nameOf = (p: Person) => p.name || (p.id === OWNER ? "Host" : "Someone");
export const cleanName = (s: unknown) => String(s || "").replace(/\s+/g, " ").trim().slice(0, 30);
export const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const newId = () => randomBytes(5).toString("hex");
const WEEK2 = 14 * 86400000;
export function newInvite() { const code = secret(); return { code, invite: { hash: sha(code), until: new Date(Date.now() + WEEK2).toISOString() } }; }
export function addPerson(all: Person[], id: string, name: string, kitchen: string, invite: Person["invite"]): Person[] {
  return [...all, { id, name, color: COLORS[all.length % COLORS.length], kitchen: kitchen === "own" ? id : kitchen, share: {}, ver: 0, invite }];
}
export async function byInvite(code: string) { const h = sha(code); return (await loadPeople()).find((p) => p.invite?.hash === h && p.invite.until > new Date().toISOString()) || null; }

// Each person's phone has its own key, so a sync always lands with its owner. Only a fingerprint of the key is stored.
export function newSyncKey(id: string) { const key = `mon_${id}_${secret()}`; return { key, sync: { hash: sha(key), at: new Date().toISOString() } }; }
export async function bySyncKey(key: string): Promise<{ id: string; ok: boolean } | null> {
  const id = /^mon_([a-z0-9]+)_/.exec(key)?.[1]; if (!id) return null;
  const p = (await loadPeople()).find((x) => x.id === id && x.pass);
  return p ? { id, ok: !!p.sync && p.sync.hash === sha(key) } : null;
}
