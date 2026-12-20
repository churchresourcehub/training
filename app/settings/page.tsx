import { loadSettings } from "@/lib/data";
export const dynamic = "force-dynamic";
export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const s = await loadSettings(); const sp = await searchParams;
  return (<main className="shell" style={{ maxWidth: 560 }}>
    <div className="dayhead"><div><h1>Targets</h1><div className="when">The hub measures each day against these.</div></div></div>
    <form method="post" action="/api/settings" className="panel" style={{ display: "grid", gap: 14 }}>
      <label>Calories a day<input type="number" name="kcalTarget" defaultValue={s.kcalTarget} inputMode="numeric" /></label>
      <label>Protein a day, in grams<input type="number" name="proteinTarget" defaultValue={s.proteinTarget} inputMode="numeric" /></label>
      <label>Goal weight in pounds (optional)<input type="number" step="0.1" name="weightGoal" defaultValue={s.weightGoal ?? ""} inputMode="decimal" /></label>
      <div className="row-btns" style={{ marginTop: 0 }}><button className="btn go">Save targets</button>{sp.saved ? <span className="small mute" style={{ alignSelf: "center" }}>Targets saved.</span> : null}</div>
    </form>
  </main>);
}
