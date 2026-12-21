import { parsePayload, mergeDay } from "./health";
import { updateJson, writeJson } from "./store";
import type { DayDoc } from "./types";
// Shared by the phone's automatic export and the manual file upload on Setup.
export async function ingestPayload(body: any, via: "phone" | "upload") {
  const { byDate, seen } = parsePayload(body);
  for (const [date, inc] of byDate) {
    await updateJson<DayDoc>(`days/${date}.json`, { date, metrics: {}, workouts: [] }, (cur) => mergeDay(cur, inc));
  }
  await writeJson("raw/latest.json", { receivedAt: new Date().toISOString(), days: [...byDate.keys()].sort(), points: seen, via });
  return { days: byDate.size, points: seen };
}
