import { APP } from "@/lib/brand";
// Reads the recipe behind a link: a recipe site, or the caption of a public social post. Server only.
// People supply these addresses, so every hop is checked: web ports only, public addresses only, and the address that
// was checked is the one that gets connected to. It says who it is and never signs in or gets around a block.
import http from "node:http";
import https from "node:https";
import dns from "node:dns";
import net from "node:net";
import zlib from "node:zlib";

const UA = "Mozilla/5.0 (compatible; RecipeReader/1.0)";
const MAX = 4_000_000, HOPS = 5;
const closed = new net.BlockList();
for (const [a, n] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3]] as [string, number][]) closed.addSubnet(a, n, "ipv4");
for (const [a, n] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20]] as [string, number][]) closed.addSubnet(a, n, "ipv6");
const open6 = new net.BlockList(); open6.addSubnet("2000::", 3, "ipv6"); // everything outside this range is private, local or a wrapper around IPv4
export function isPublic(ip: string) { const f = net.isIP(ip); return f === 4 ? !closed.check(ip, "ipv4") : f === 6 ? open6.check(ip, "ipv6") && !closed.check(ip, "ipv6") : false; }

export class LinkError extends Error {}
export function parseLink(raw: string): URL | null {
  const m = /https?:\/\/[^\s<>"']+/i.exec(raw) || /^(?:[\w-]+\.)+[a-z]{2,}\/[^\s<>"']*$/i.exec(raw.trim()); if (!m) return null;
  try { const u = new URL(/^https?:/i.test(m[0]) ? m[0].replace(/[),.;]+$/, "") : `https://${m[0]}`); allowed(u); return u; } catch { return null; }
}
function allowed(u: URL) {
  const h = u.hostname.replace(/^\[|\]$/g, "");
  if (!/^https?:$/.test(u.protocol) || u.port || u.username || u.password || (net.isIP(h) ? !isPublic(h) : !h.includes(".") || /\.(local|internal|localhost)\.?$/i.test(h))) throw new LinkError("That link can't be opened from here.");
}
const lookup: net.LookupFunction = (host, opts, cb) => dns.lookup(host, { all: true, verbatim: true }, (err, list) => {
  if (err) return cb(err, "", 0);
  if (!list.length || list.some((a) => !isPublic(a.address))) return cb(Object.assign(new Error("private address"), { code: "EPRIVATE" }) as NodeJS.ErrnoException, "", 0);
  if ((opts as any).all) (cb as any)(null, list); else cb(null, list[0].address, list[0].family);
});
function once(u: URL, signal: AbortSignal): Promise<{ status: number; to?: string; type: string; body: string }> {
  return new Promise((ok, no) => {
    const req = (u.protocol === "https:" ? https : http).get(u, { lookup, signal, agent: false, headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml", "accept-language": "en-US,en", "accept-encoding": "gzip, br, deflate" } }, (res) => {
      const status = res.statusCode || 0, to = res.headers.location, type = String(res.headers["content-type"] || "");
      if (status >= 300 && status < 400 && to) { res.destroy(); return ok({ status, to, type, body: "" }); }
      if (type && !/html|xml|text\/plain/i.test(type)) { res.destroy(); return ok({ status, type, body: "" }); }
      const enc = String(res.headers["content-encoding"] || ""), un = /br/.test(enc) ? zlib.createBrotliDecompress() : /gzip|deflate/.test(enc) ? zlib.createUnzip() : null;
      const parts: Buffer[] = []; let n = 0, ended = false;
      const done = () => { if (ended) return; ended = true; res.destroy(); un?.destroy(); ok({ status, type, body: Buffer.concat(parts).toString("utf8") }); };
      const s = un ? res.pipe(un) : res;
      s.on("data", (d: Buffer) => { if (ended) return; parts.push(d); n += d.length; if (n >= MAX) done(); }); s.on("end", done);
      const fail = (e: Error) => { if (!ended) { ended = true; no(e); } }; s.on("error", fail); res.on("error", fail); res.on("aborted", () => fail(new Error("cut off")));
    });
    req.on("error", no);
  });
}
export async function getPage(start: URL, signal: AbortSignal): Promise<{ url: URL; status: number; body: string }> {
  let u = start;
  for (let i = 0; i <= HOPS; i++) { allowed(u); const r = await once(u, signal); if (!r.to) return { url: u, status: r.status, body: r.body }; u = new URL(r.to, u); }
  throw new LinkError("That link keeps forwarding somewhere else.");
}

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", frac12: "½", frac14: "¼", frac34: "¾", deg: "°", ndash: "-", mdash: ", ", rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', hellip: "...", eacute: "é", ntilde: "ñ" };
const point = (n: number) => { try { return String.fromCodePoint(n); } catch { return ""; } };
const ents = (s: string) => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (m, x, d, n) => (x ? point(parseInt(x, 16)) : d ? point(+d) : NAMED[n] ?? m));
const plain = (h: string) => ents(h.replace(/<(script|style|noscript|svg|nav|footer|header|form|iframe)\b[\s\S]*?<\/\1>/gi, " ").replace(/<br\s*\/?>|<\/(p|div|li|h\d|tr|ul|ol)>/gi, "\n").replace(/<[^>]+>/g, " ")).replace(/[ \t\u00a0]+/g, " ").replace(/ ?\n[\s]*/g, "\n").trim();
function meta(html: string, name: string) {
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) if (new RegExp(`(?:property|name)=["']${name}["']`, "i").test(tag)) { const c = /content=(?:"([^"]*)"|'([^']*)')/i.exec(tag); if (c) return ents(c[1] ?? c[2]).trim(); }
  return "";
}
const list = (v: any): any[] => (Array.isArray(v) ? v : v == null ? [] : [v]);
const words = (v: any): string => (typeof v === "string" ? plain(v) : typeof v === "number" ? String(v) : "");
function steps(v: any): string[] { return list(v).flatMap((s) => (typeof s === "string" ? plain(s).split("\n") : s?.itemListElement ? steps(s.itemListElement) : [words(s?.text) || words(s?.name)])).filter(Boolean); }
// Recipe sites describe the recipe for search engines in a standard form, which beats reading the page around it.
export function fromData(html: string): { name: string; text: string } | null {
  for (const m of html.matchAll(/<script\b[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let d: any; try { d = JSON.parse(m[1].trim()); } catch { try { d = JSON.parse(m[1].replace(/[\u0000-\u001f]+/g, " ")); } catch { continue; } }
    const todo = [...list(d)]; let r: any, seen = 0;
    while (todo.length && seen++ < 400) { const o = todo.shift(); if (!o || typeof o !== "object") continue; if (list(o["@type"]).includes("Recipe") && list(o.recipeIngredient ?? o.ingredients).length > 1) { r = o; break; } todo.push(...list(o["@graph"]), ...list(o.mainEntity), ...list(o.mainEntityOfPage)); }
    if (!r) continue;
    const n = r.nutrition && typeof r.nutrition === "object" ? Object.entries(r.nutrition).filter(([k, v]) => !k.startsWith("@") && words(v)).map(([k, v]) => `${k}: ${words(v)}`).join(", ") : "";
    const text = [`Title: ${words(r.name)}`, `Yield: ${list(r.recipeYield).map(words).join(", ")}`, `Total time: ${words(r.totalTime)}, prep ${words(r.prepTime)}, cook ${words(r.cookTime)}`, "Ingredients:", ...list(r.recipeIngredient ?? r.ingredients).map(words), "Method:", ...steps(r.recipeInstructions), n ? `Nutrition per serving, from the site: ${n}` : ""].filter(Boolean).join("\n");
    return { name: words(r.name), text: text.slice(0, 14000) };
  }
  return null;
}
const SITES: [string, RegExp][] = [["Instagram", /(^|\.)(instagram\.com|instagr\.am)$/], ["TikTok", /(^|\.)tiktok\.com$/], ["YouTube", /(^|\.)(youtube\.com|youtu\.be)$/], ["Facebook", /(^|\.)(facebook\.com|fb\.watch|fb\.com)$/], ["Pinterest", /(^|\.)(pinterest\.[a-z.]{2,6}|pin\.it)$/]];
export const siteOf = (u: URL) => SITES.find(([, r]) => r.test(u.hostname))?.[0] || u.hostname.replace(/^www\./, "");
const social = (u: URL) => SITES.some(([, r]) => r.test(u.hostname));
function tidy(u: URL) { const c = new URL(u); c.hash = ""; for (const k of [...c.searchParams.keys()]) if (/^(utm_|fbclid|gclid|igsh|igshid|si|_[rt]$|is_from|sender_|share_|mibextid|rdid|pp$|feature$|lang$)/i.test(k)) c.searchParams.delete(k); return c.toString().slice(0, 500); }
const str = (s: string) => { try { return JSON.parse(`"${s}"`) as string; } catch { return ""; } };
async function caption(site: string, u: URL, html: string, signal: AbortSignal): Promise<string> {
  if (site === "Instagram") {
    const id = /\/(?:p|reels?|tv)\/([\w-]{5,})/.exec(u.pathname)?.[1];
    if (id) try { const e = await getPage(new URL(`https://www.instagram.com/p/${id}/embed/captioned/`), signal), m = /class="Caption"[^>]*>([\s\S]*?)(?:<div class="CaptionComments"|<\/body>)/.exec(e.body); if (m) { const t = plain(m[1]); if (t.length > 40) return t; } } catch { /* the page itself may still have it */ }
    return id ? meta(html, "og:description") : "";
  }
  if (site === "TikTok") { const m = /<script[^>]*__UNIVERSAL_DATA_FOR_REHYDRATION__[^>]*>([\s\S]*?)<\/script>/.exec(html); try { return String(JSON.parse(m![1]).__DEFAULT_SCOPE__["webapp.video-detail"].itemInfo.itemStruct.desc || ""); } catch { return meta(html, "og:description"); } }
  if (site === "YouTube") { const d = /"shortDescription":"((?:[^"\\]|\\.)*)"/.exec(html); return d ? [meta(html, "og:title"), str(d[1])].join("\n") : ""; }
  if (site === "Facebook") { const t = meta(html, "og:title"), d = meta(html, "og:description"); return /^log ?in/i.test(t) || !d ? "" : `${t}\n${d}`; }
  return [meta(html, "og:title"), meta(html, "og:description")].join("\n").trim();
}
// "2 tbsp", "400 g", "1/2 cup": two of these means somebody wrote the recipe down
const amounts = (s: string) => (s.match(/(?:\d|[¼½¾⅓⅔])\s*(?:cups?|c|tbsps?|tablespoons?|tsps?|teaspoons?|g|grams?|kg|ml|oz|ounces?|lbs?|pounds?|cloves?|cans?|sticks?)\b/gi) || []).length;
const about = (s: string) => new Set((s.toLowerCase().match(/[a-z]{4,}/g) || []).filter((w) => !/^(recipe|recipes|easy|best|full|video|with|this|that|homemade|quick|simple|dinner|minute|minutes|https|from|your|make)$/.test(w)));

export type Found = { url: string; site: string; how: "data" | "caption" | "page"; text: string };
export async function readLink(start: URL): Promise<Found> {
  const signal = AbortSignal.timeout(18_000), site0 = siteOf(start);
  const blocked = `${site0} wouldn't show that page to ${APP}.`;
  let p: Awaited<ReturnType<typeof getPage>>;
  try { p = await getPage(start, signal); }
  catch (e: any) { if (e instanceof LinkError) throw e; throw new LinkError(e?.code === "EPRIVATE" ? "That link can't be opened from here." : e?.code === "ENOTFOUND" ? "That address doesn't exist. Check the link." : signal.aborted ? `${site0} took too long to answer.` : blocked); }
  const site = siteOf(p.url), soc = social(p.url);
  if (p.status === 404 || p.status === 410) throw new LinkError("That page is gone, or the link is missing a piece.");
  if (p.status >= 400 || !p.body) throw new LinkError(blocked);
  // another page that a post points to only counts if it holds a written recipe
  const follow = async (href: string, title?: string): Promise<Found | null> => { try { const u = parseLink(href); if (!u || social(u)) return null; const q = await getPage(u, signal); if (q.status >= 400) return null; const d = fromData(q.body);
    if (!d || (title && ![...about(d.name)].some((w) => about(title).has(w)))) return null; return { url: tidy(q.url), site: siteOf(q.url), how: "data", text: d.text }; } catch { return null; } };
  if (site === "Pinterest") { const to = meta(p.body, "og:see_also") || meta(p.body, "pinterestapp:source"), hit = to ? await follow(to) : null; if (hit) return hit; }
  const d = fromData(p.body); if (d) return { url: tidy(p.url), site, how: "data", text: d.text };
  if (soc) {
    const text = (await caption(site, p.url, p.body, signal)).slice(0, 12000);
    if (amounts(text) < 2) for (const m of [...text.matchAll(/https?:\/\/[^\s<>"')]+/g)].slice(0, 3)) { const hit = await follow(m[0], text.replace(/https?:\S+/g, " ").slice(0, 300)); if (hit) return hit; }
    if (text.trim().length < 20) throw new LinkError(`${site} wouldn't show that post's caption to ${APP}. It may be private, or need a sign-in.`);
    return { url: tidy(p.url), site, how: "caption", text };
  }
  const main = /<article\b[\s\S]*<\/article>/i.exec(p.body)?.[0] || /<main\b[\s\S]*<\/main>/i.exec(p.body)?.[0] || p.body;
  const text = `${meta(p.body, "og:title")}\n${plain(main)}`.trim().slice(0, 14000);
  if (text.length < 80) throw new LinkError(blocked);
  return { url: tidy(p.url), site, how: "page", text };
}
