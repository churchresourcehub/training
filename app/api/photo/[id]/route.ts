import { getPhoto } from "@/lib/store";
import { mine } from "@/lib/people";
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[a-z0-9-]+$/i.test(id)) return new Response("bad id", { status: 400 });
  const s = await getPhoto((await mine())(`photos/${id}.jpg`));
  if (!s) return new Response("not found", { status: 404 });
  return new Response(s, { headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=86400" } });
}
