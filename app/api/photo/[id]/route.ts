import { getPhoto } from "@/lib/store";
import { mine, myId } from "@/lib/people";
import { friendPhoto } from "@/lib/friends";
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[a-z0-9-]+$/i.test(id)) return new Response("bad id", { status: 400 });
  // ?of= asks for a friend's photo, which is checked against their sharing every time and never kept by the browser.
  const of = new URL(req.url).searchParams.get("of"), path = of ? await friendPhoto(await myId(), of, id) : (await mine())(`photos/${id}.jpg`);
  const s = path ? await getPhoto(path) : null;
  if (!s) return new Response("not found", { status: 404 });
  return new Response(s, { headers: { "content-type": "image/jpeg", "cache-control": of ? "private, no-store" : "private, max-age=86400" } });
}
