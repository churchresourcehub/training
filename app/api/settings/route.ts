import { NextResponse } from "next/server";
import { updateJson } from "@/lib/store";
import { mine } from "@/lib/people";
import type { Settings } from "@/lib/types";
export async function POST(req: Request) {
  const at = await mine(), f = await req.formData();
  const n = (k: string) => { const v = Number(f.get(k)); return Number.isFinite(v) && v > 0 ? v : undefined; };
  await updateJson<Partial<Settings>>(at("settings.json"), {}, (cur) => ({ ...cur, kcalTarget: n("kcalTarget") ?? cur.kcalTarget ?? 2000, proteinTarget: n("proteinTarget") ?? cur.proteinTarget ?? 100, weightGoal: n("weightGoal"), unset: false }));
  return NextResponse.redirect(new URL("/settings?saved=1", req.url), 303);
}
// Whether the plan on the Workouts tab is this person's own.
export async function PATCH(req: Request) {
  const { followPlan } = await req.json().catch(() => ({}));
  await updateJson<Partial<Settings>>((await mine())("settings.json"), {}, (cur) => ({ ...cur, followPlan: !!followPlan }));
  return NextResponse.json({ ok: true });
}
