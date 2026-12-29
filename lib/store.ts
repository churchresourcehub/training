import { get, put, del, head, list, BlobPreconditionFailedError } from "@vercel/blob";
import { promises as fs } from "fs";
import { join, dirname } from "path";
// Local folder instead of Vercel Blob, for development only. Never active in a production build.
const LOCAL = process.env.NODE_ENV !== "production" ? process.env.HUB_LOCAL_DIR : undefined;

export async function readJson<T>(path: string): Promise<{ data: T | null; etag: string | null }> {
  if (LOCAL) { try { return { data: JSON.parse(await fs.readFile(join(LOCAL, path), "utf8")) as T, etag: null }; } catch { return { data: null, etag: null }; } }
  try {
    const r = await get(path, { access: "private", useCache: false });
    if (!r || r.statusCode !== 200) return { data: null, etag: null };
    const text = await new Response(r.stream).text();
    return { data: JSON.parse(text) as T, etag: r.blob.etag };
  } catch (e: any) {
    if (/not.?found|does not exist/i.test(String(e?.message || e))) return { data: null, etag: null };
    throw e;
  }
}

export async function writeJson(path: string, data: unknown, ifMatch?: string | null) {
  if (LOCAL) { await fs.mkdir(dirname(join(LOCAL, path)), { recursive: true }); await fs.writeFile(join(LOCAL, path), JSON.stringify(data)); return; }
  await put(path, JSON.stringify(data), {
    access: "private", contentType: "application/json", addRandomSuffix: false, allowOverwrite: true,
    ...(ifMatch ? { ifMatch } : {}),
  });
}

// The Blob SDK's errors all carry the name "Error", so they have to be told apart by class or message.
const clashed = (e: any) => e instanceof BlobPreconditionFailedError || /precondition|etag mismatch/i.test(String(e?.message || e));
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Read, change, write back. If something else wrote the file in between, read again and retry.
// A sync must never fail outright over this, so after the retries it re-reads once more and writes without the check.
export async function updateJson<T>(path: string, fallback: T, fn: (cur: T) => T) {
  for (let i = 0; i < 10; i++) {
    // From the second try on, ask the storage API for the file's tag instead of trusting the one that came with the download.
    // The tag has to come before the contents. The other way round, a save landing in between gets a fresh tag matched to old contents, and is wiped out.
    let first: string | null = null;
    if (i > 0 && !LOCAL) { try { first = (await head(path)).etag; } catch {} }
    const { data, etag } = await readJson<T>(path), tag = first || etag;
    const next = fn(data ?? structuredClone(fallback));
    try { await writeJson(path, next, tag); return next; }
    catch (e: any) { if (!clashed(e)) throw e; await pause(120 + Math.random() * 400 * (i + 1)); }
  }
  const { data } = await readJson<T>(path);
  const next = fn(data ?? structuredClone(fallback));
  await writeJson(path, next);
  return next;
}

export async function putPhoto(path: string, bytes: Buffer) {
  if (LOCAL) { await fs.mkdir(dirname(join(LOCAL, path)), { recursive: true }); await fs.writeFile(join(LOCAL, path), bytes); return; }
  await put(path, bytes, { access: "private", contentType: "image/jpeg", addRandomSuffix: false, allowOverwrite: true });
}
export async function getPhoto(path: string): Promise<BodyInit | null> {
  if (LOCAL) { try { return new Uint8Array(await fs.readFile(join(LOCAL, path))); } catch { return null; } }
  const r = await get(path, { access: "private" });
  return r && r.statusCode === 200 ? r.stream : null;
}
// Deletes every file in one person's or one kitchen's folder. The shape of the folder name is checked so it can never match anything wider.
export async function removeAll(prefix: string) {
  if (!/^(u|kitchen)\/[a-z0-9]{6,20}\/$/.test(prefix)) throw new Error("bad folder");
  if (LOCAL) { await fs.rm(join(LOCAL, prefix), { recursive: true, force: true }); return; }
  for (let i = 0; i < 200; i++) { const { blobs } = await list({ prefix, limit: 500 }); if (!blobs.length) return; await del(blobs.map((b) => b.url)); }
  throw new Error("Some files are still there.");
}
export async function deletePhoto(path: string) { try { if (LOCAL) await fs.unlink(join(LOCAL, path)); else await del(path); } catch {} }
