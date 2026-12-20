import { NextResponse } from "next/server";
import { parsePayload, mergeDay } from "@/lib/health";
import { updateJson, writeJson } from "@/lib/store";
import type { DayDoc } from "@/lib/types";
export const maxDuration = 60;
export async function POST(req: Request) {
  const tok = process.env.INGEST_TOKEN;
  const auth = req.headers.get("authorization") || "";
  if (!tok || auth !== `Bearer ${tok}`) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Body must be JSON. Set Export Format to JSON in Health Auto Export." }, { status: 400 }); }
  const { byDate, seen } = parsePayload(body);
  for (const [date, inc] of byDate) {
    await updateJson<DayDoc>(`days/${date}.json`, { date, metrics: {}, workouts: [] }, (cur) => mergeDay(cur, inc));
  }
  // keep a small sample of the last payload so the shape can be checked
  const sample = JSON.stringify(body).slice(0, 20000);
  await writeJson("raw/latest.json", { receivedAt: new Date().toISOString(), days: [...byDate.keys()], points: seen, sample });
  return NextResponse.json({ ok: true, days: byDate.size, points: seen });
}
