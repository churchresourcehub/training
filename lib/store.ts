import { get, put, del } from "@vercel/blob";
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
    if (String(e?.name || e).includes("NotFound")) return { data: null, etag: null };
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

// read-modify-write with retry on concurrent change
export async function updateJson<T>(path: string, fallback: T, fn: (cur: T) => T) {
  for (let i = 0; i < 4; i++) {
    const { data, etag } = await readJson<T>(path);
    const next = fn(data ?? structuredClone(fallback));
    try { await writeJson(path, next, etag); return next; }
    catch (e: any) { if (!String(e?.name || e).includes("Precondition")) throw e; }
  }
  throw new Error("Could not save after retries: " + path);
}

export async function putPhoto(id: string, bytes: Buffer) {
  await put(`photos/${id}.jpg`, bytes, { access: "private", contentType: "image/jpeg", addRandomSuffix: false, allowOverwrite: true });
}
export async function getPhoto(id: string) {
  const r = await get(`photos/${id}.jpg`, { access: "private" });
  return r && r.statusCode === 200 ? r.stream : null;
}
export async function deletePhoto(id: string) { try { await del(`photos/${id}.jpg`); } catch {} }
