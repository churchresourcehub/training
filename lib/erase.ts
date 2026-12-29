import { readJson, updateJson, removeAll } from "./store";
import { changePeople, loadPeople } from "./people";
import { OWNER } from "./auth";
import { RECIPES, type RecipeDoc } from "./cook";
import { CH_FILE, type ChallengeDoc } from "./challenge";
// Deletes a person and everything of theirs. The account goes first, so nothing can sync in or sign in while the files are going.
// The id is noted before the files are touched and crossed off after, so a deletion cut short is finished by the next one.
const LIST = "erasing.json";
type Doc = { ids: { id: string; kitchen: string }[] };
const okId = (s: string) => /^[a-z0-9]{6,20}$/.test(s) && s !== OWNER;
export async function erase(id: string) {
  if (!okId(id)) throw new Error("That account can't be deleted.");
  const all = await loadPeople(), p = all.find((x) => x.id === id); if (!p) return;
  const kitchen = p.kitchen !== "home" && !all.some((x) => x.id !== id && x.kitchen === p.kitchen) ? p.kitchen : "";
  await updateJson<Doc>(LIST, { ids: [] }, (d) => ({ ids: [...d.ids.filter((x) => x.id !== id), { id, kitchen }] }));
  await changePeople((cur) => cur.filter((x) => x.id !== id).map((x) => (x.alerts?.includes(id) ? { ...x, alerts: x.alerts.filter((a) => a !== id) } : x)));
  await updateJson<RecipeDoc>(RECIPES, { items: [] }, (d) => ({ items: d.items.filter((r) => r.by !== id) }));
  await updateJson<ChallengeDoc>(CH_FILE, { items: [] }, (d) => ({ items: d.items.map((c) => ({ ...c, by: c.by === id ? "" : c.by, joined: c.joined.filter((x) => x !== id) })) }));
  await finish();
}
export async function finish() {
  const left = (await readJson<Doc>(LIST)).data?.ids || []; if (!left.length) return;
  const people = await loadPeople();
  for (const { id, kitchen } of left) {
    if (!okId(id) || people.some((x) => x.id === id)) continue;
    await removeAll(`u/${id}/`);
    if (okId(kitchen) && !people.some((x) => x.kitchen === kitchen)) await removeAll(`kitchen/${kitchen}/`);
    await updateJson<Doc>(LIST, { ids: [] }, (d) => ({ ids: d.ids.filter((x) => x.id !== id) }));
  }
}
