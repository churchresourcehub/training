import { notFound } from "next/navigation";
import { loadRecipes } from "@/lib/kitchen";
import { me } from "@/lib/people";
import { OWNER } from "@/lib/auth";
import { today } from "@/lib/dates";
import { RecipeView } from "../../forms";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const p = await me(), { id } = await params, r = (await loadRecipes()).find((x) => x.id === id); if (!r) notFound();
  return (<main className="shell"><div className="dayhead"><div><h1 style={{ fontSize: "clamp(34px,8vw,54px)" }}>{r.title}</h1><div className="when">{[r.minutes ? `${r.minutes} minutes` : "", `serves ${r.serves}`].filter(Boolean).join(", ")}</div></div></div><RecipeView r={r} today={today()} canDelete={r.by === p.id || p.id === OWNER} /></main>);
}
