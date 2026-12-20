import { NextResponse } from "next/server";
import { parsePayload, mergeDay } from "@/lib/health";
import { updateJson, writeJson } from "@/lib/store";
import type { DayDoc } from "@/lib/types";
export const maxDuration = 60;
// Remember why the last export was turned away, so Setup can say so. At most one note a minute.
let lastNote = 0;
async function reject(reason: string) {
  if (Date.now() - lastNote < 60000) return;
  lastNote = Date.now();
  try { await writeJson("raw/rejected.json", { at: new Date().toISOString(), reason }); } catch {}
}
export async function POST(req: Request) {
  const tok = process.env.INGEST_TOKEN;
  const auth = req.headers.get("authorization") || "";
  if (!tok || auth !== `Bearer ${tok}`) {
    await reject(!auth ? "No Authorization header was sent." : !auth.startsWith("Bearer ") ? "The Authorization value has to start with the word Bearer and a space." : "The token after Bearer doesn't match INGEST_TOKEN in Vercel.");
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  let body: any;
  try { body = await req.json(); } catch {
    await reject("The export wasn't JSON. Set Export Format to JSON.");
    return NextResponse.json({ error: "Body must be JSON. Set Export Format to JSON in Health Auto Export." }, { status: 400 });
  }
  const { byDate, seen } = parsePayload(body);
  for (const [date, inc] of byDate) {
    await updateJson<DayDoc>(`days/${date}.json`, { date, metrics: {}, workouts: [] }, (cur) => mergeDay(cur, inc));
  }
  // keep a small sample of the last payload so the shape can be checked
  const sample = JSON.stringify(body).slice(0, 20000);
  await writeJson("raw/latest.json", { receivedAt: new Date().toISOString(), days: [...byDate.keys()], points: seen, sample });
  return NextResponse.json({ ok: true, days: byDate.size, points: seen });
}
