import { NextResponse } from "next/server";
import { writeJson } from "@/lib/store";
export async function POST(req: Request) {
  const f = await req.formData();
  const n = (k: string) => { const v = Number(f.get(k)); return Number.isFinite(v) && v > 0 ? v : undefined; };
  await writeJson("settings.json", { kcalTarget: n("kcalTarget") ?? 2200, proteinTarget: n("proteinTarget") ?? 180, weightGoal: n("weightGoal") });
  return NextResponse.redirect(new URL("/settings?saved=1", req.url), 303);
}
