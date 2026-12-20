import { configStatus, storageCheck } from "@/lib/data";
import { readJson } from "@/lib/store";
export const dynamic = "force-dynamic";
export default async function Setup() {
  const c = configStatus();
  let last: any = null; if (c.blob) { try { last = (await readJson<any>("raw/latest.json")).data; } catch {} }
  const store = c.blob ? await storageCheck() : { ok: false, error: "No Blob store is connected to this project." };
  const Item = ({ ok, label }: { ok: boolean; label: string }) => <div className="row"><span className={"pill " + (ok ? "ok" : "")}>{ok ? "set" : "missing"}</span><span className="t"><code>{label}</code></span></div>;
  return (<main className="wrap" style={{ maxWidth: 720 }}>
    <h1>Setup</h1>
    <section className="card" style={{ marginTop: 12 }}><h2>Environment variables in Vercel</h2>
      <Item ok={c.blob} label="Blob store (BLOB_STORE_ID or BLOB_READ_WRITE_TOKEN)" /><Item ok={c.password} label="PASSWORD" /><Item ok={c.anthropic} label="ANTHROPIC_API_KEY" /><Item ok={c.ingest} label="INGEST_TOKEN" />
      <div className="row"><span className={"pill " + (store.ok ? "ok" : "")}>{store.ok ? "working" : "failing"}</span><span className="t">Storage read and write test{store.ok ? "" : `: ${store.error}`}</span></div>
      <p className="sub">Set these under Project, Settings, Environment Variables, then redeploy. Values never show here.</p>
    </section>
    <section className="card" style={{ marginTop: 12 }}><h2>Apple Health and Garmin</h2>
      <ol>
        <li>In the Garmin Connect app: More, Settings, Connected Apps, Apple Health. Turn on every category.</li>
        <li>Install Health Auto Export on your iPhone and start Premium (the REST API automation needs it).</li>
        <li>Automations, new, type REST API. URL: <code>https://YOUR-SITE/api/ingest</code></li>
        <li>Header: <code>Authorization</code> with value <code>Bearer</code>, a space, then your INGEST_TOKEN.</li>
        <li>Format JSON. Time grouping: Day. Date range: last 7 days. Include workouts.</li>
        <li>Metrics: Steps, Active Energy, Resting Energy, Resting Heart Rate, Heart Rate Variability, Weight, Sleep Analysis, VO2 Max, Exercise Time, Walking + Running Distance.</li>
        <li>Sync cadence: every hour or so. Tap Manual Export once to test.</li>
      </ol>
    </section>
    <section className="card" style={{ marginTop: 12 }}><h2>Last health sync</h2>
      {last ? <div className="sub">{new Date(last.receivedAt).toLocaleString("en-US", { timeZone: "America/Chicago" })} · {last.points} data points across {last.days?.length} days</div> : <div className="sub">Nothing received yet.</div>}
    </section>
    <section className="card" style={{ marginTop: 12 }}><h2>Add to Home Screen</h2>
      <p className="sub">In Safari, Share, then Add to Home Screen. It opens like an app.</p></section>
  </main>);
}
