import { NextResponse } from "next/server";
import { updateJson } from "@/lib/store";
import { mine } from "@/lib/people";
import { today } from "@/lib/dates";
import { SITES, type MeasureDoc } from "@/lib/types";

// Save one day's tape-measure readings. Saving the same date again replaces that day; blank fields are left out.
export async function POST(req: Request) {
  const { date, values } = await req.json().catch(() => ({}));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "") || date > today()) return NextResponse.json({ error: "Pick a date that isn't in the future." }, { status: 400 });
  const v: Record<string, number> = {};
  for (const [k] of SITES) { const n = Number(values?.[k]); if (values?.[k] !== "" && values?.[k] != null && Number.isFinite(n) && n > 3 && n < 90) v[k] = Math.round(n * 100) / 100; }
  if (!Object.keys(v).length) return NextResponse.json({ error: "Enter at least one measurement, in inches." }, { status: 400 });
  await updateJson<MeasureDoc>((await mine())("measure.json"), { entries: [] }, (d) => ({ entries: [...d.entries.filter((e) => e.date !== date), { date, v }].sort((a, b) => a.date.localeCompare(b.date)) }));
  return NextResponse.json({ ok: true });
}
export async function DELETE(req: Request) {
  const { date } = await req.json().catch(() => ({}));
  await updateJson<MeasureDoc>((await mine())("measure.json"), { entries: [] }, (d) => ({ entries: d.entries.filter((e) => e.date !== date) }));
  return NextResponse.json({ ok: true });
}
