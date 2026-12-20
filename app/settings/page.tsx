import { loadSettings } from "@/lib/data";
export const dynamic = "force-dynamic";
export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const s = await loadSettings(); const sp = await searchParams;
  return (<main className="wrap" style={{ maxWidth: 480 }}>
    <h1>Targets</h1>
    <form method="post" action="/api/settings" className="card grid" style={{ marginTop: 12 }}>
      <label>Daily calories<input type="number" name="kcalTarget" defaultValue={s.kcalTarget} /></label>
      <label>Daily protein (g)<input type="number" name="proteinTarget" defaultValue={s.proteinTarget} /></label>
      <label>Goal weight (lb, optional)<input type="number" step="0.1" name="weightGoal" defaultValue={s.weightGoal ?? ""} /></label>
      <button className="btn primary">Save</button>{sp.saved ? <span className="sub">Saved.</span> : null}
    </form>
  </main>);
}
