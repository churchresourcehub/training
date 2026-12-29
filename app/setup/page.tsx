import { APP } from "@/lib/brand";
import { headers } from "next/headers";
import { configStatus, storageCheck, lastSync, lastRejected, lastKnock, lastByKind } from "@/lib/data";
import { OWNER, OPEN } from "@/lib/auth";
import { me } from "@/lib/people";
import Upload from "./upload";
import SyncKey from "./key";
export const dynamic = "force-dynamic";

function Steps({ items }: { items: (string | [string, string])[] }) {
  return <div>{items.map((it, i) => { const [a, b] = Array.isArray(it) ? it : [it, ""]; return <div className="step" key={i}><span className="bib n">{i + 1}</span><div><p>{a}</p>{b ? <p>{b}</p> : null}</div></div>; })}</div>;
}

export default async function Setup() {
  const c = configStatus();
  // Before PASSWORD is set nobody can sign in, and this page is the one that says so. It shows no personal data in that state.
  if (!c.password && !OPEN) return (<main className="shell"><div className="dayhead"><div><h1>Setup</h1><div className="when">{APP} needs a password before it can open.</div></div></div><section className="panel"><p>Add PASSWORD in Vercel under Settings, Environment Variables, then redeploy.</p></section></main>);
  const p = await me(), boss = p.id === OWNER;
  const h = await headers();
  const url = `https://${h.get("host") || "YOUR-SITE"}/api/ingest`;
  const none = Promise.resolve(null);
  const [store, last, rej, knock] = await Promise.all([c.blob ? storageCheck() : Promise.resolve({ ok: false, error: "No Blob store is connected to this project." }), c.blob ? lastSync() : none, c.blob ? lastRejected() : none, c.blob ? lastKnock() : none]);
  const kinds = c.blob ? await lastByKind() : { metrics: null, workouts: null };
  const when = (iso: string) => new Date(iso).toLocaleString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const rejNewer = rej && (!last || rej.at > last.receivedAt);
  const S = ({ ok, children }: { ok: boolean; children: React.ReactNode }) => <div className="status"><span className={"dot" + (ok ? " ok" : "")} /><span>{children}</span></div>;
  return (<main className="shell">
    <div className="dayhead"><div><h1>Sync</h1><div className="when">Everything flows into Apple Health first, then one app sends it here.</div></div><a className="btn sm" href="/settings">Targets</a></div>
    <div className="cols flip">
      <div>
        <section className="panel"><h2 className="head">Status</h2>
          <div style={{ marginTop: 8 }}>
            {boss ? <S ok={c.password}>Password</S> : null}
            <S ok={c.blob && store.ok}>Storage{c.blob && !store.ok ? `: ${store.error}` : ""}</S>
            <S ok={c.anthropic}>Food photos (Anthropic key)</S>
            <S ok={boss ? c.ingest : !!p.sync}>{boss ? "Health sync token" : p.sync ? `Your sync key, made ${when(p.sync.at)}` : "Your sync key: not made yet"}</S>
            <S ok={!!last && !rejNewer}>{last ? `Last health sync: ${when(last.receivedAt)}, ${last.points} readings${last.via === "upload" ? " from a file upload" : ""}${last.points === 0 ? ". The export arrived but had nothing the hub recognizes, so check the selected metrics." : ""}` : "Last health sync: nothing received yet"}</S>
            {rejNewer ? <S ok={false}>An export was turned away at {when(rej!.at)}. {rej!.reason}</S> : null}
            <S ok={!!kinds.metrics}>{kinds.metrics ? `Health numbers automation: ${when(kinds.metrics.at)}, ${kinds.metrics.metrics.length} metrics, from ${kinds.metrics.sources.join(", ") || "no named source"}` : "Health numbers automation: no export seen since this check was added"}</S>
            <S ok={!!kinds.workouts}>{kinds.workouts ? `Workouts automation: ${when(kinds.workouts.at)}, ${kinds.workouts.workouts} workouts${kinds.workouts.sources.length ? `, from ${kinds.workouts.sources.join(", ")}` : ""}` : "Workouts automation: no export seen since this check was added"}</S>
            <S ok={!!knock}>{knock ? `Your phone last reached the hub ${when(knock.at)}` : "Your phone hasn't reached the hub yet. If you've run the automation, the URL in it is the first thing to check."}</S>
          </div>
          {boss ? <p className="small mute" style={{ marginTop: 10 }}>Anything red about a password, key or storage is fixed in Vercel under Settings, Environment Variables, followed by a redeploy.</p> : null}</section>
        {boss ? null : <section className="panel"><h2 className="head">Your sync key</h2><p className="small mute" style={{ marginTop: 8 }}>This tells {APP} that what your phone sends belongs to you. You'll paste it into Health Auto Export.</p><SyncKey has={!!p.sync} /></section>}
        <section className="panel"><h2 className="head">No watch, no app?</h2><p className="small mute" style={{ marginTop: 8 }}>You can type in steps, workouts, weight and sleep. They count in Challenges the same as synced ones.</p><div className="row-btns"><a className="btn sm" href="/enter">Add by hand</a></div></section>
        <section className="panel"><h2 className="head">Load your history</h2>
          <p className="small mute" style={{ marginTop: 8 }}>The hourly sync only carries recent days. To bring in everything Apple Health has, export once and pick the file here. It can be run again any time, and nothing gets counted twice.</p>
          <p className="small mute" style={{ marginTop: 8 }}>In Health Auto Export: Health Metrics and Workouts, JSON, aggregated by Days, the full date range, with workout routes and workout metadata turned off so the file stays small.</p>
          <Upload />{last?.via === "upload" && last.first && last.last ? <p className="small mute" style={{ marginTop: 10 }}>The last file covered {last.first} to {last.last}.</p> : null}</section>
        <section className="panel"><h2 className="head">Put it on your phone</h2><p className="small mute" style={{ marginTop: 8 }}>Open this site in Safari, tap Share, then Add to Home Screen. It opens full screen like an app.</p></section>
        <section className="panel"><h2 className="head">What comes from where</h2>
          <ul style={{ margin: "10px 0 0", paddingLeft: 18, fontSize: 14.5, color: "var(--mute)", display: "grid", gap: 6 }}>
            {boss ? <><li>Garmin: workouts, steps, heart rate, sleep, calories burned</li><li>Withings: weight and body fat</li><li>Strava: nothing. It would only duplicate Garmin.</li></> : <li>Your watch or iPhone: steps, workouts, heart rate, sleep. A smart scale: weight.</li>}<li>You: food photos, how each session felt, optional routines</li>
          </ul></section>
      </div>
      <div>
        {!boss ? <section className="panel"><h2 className="head">1. Get your numbers into Apple Health</h2>
          <Steps items={[
            ["Apple Watch, or just an iPhone: nothing to do.", "Both write to Apple Health on their own."],
            ["Garmin, Fitbit, Oura, a smart scale: open that device's app and turn on Apple Health in its settings.", "Fitbit has no built-in link and needs a separate app to pass its numbers along."],
            ["If two devices count steps, pick which one wins.", "In Health: Browse, Activity, Steps, Data Sources & Access, Edit, then drag your favorite to the top."],
          ]} /></section> : <>
        <section className="panel"><h2 className="head">1. Garmin into Apple Health</h2>
          <Steps items={[
            ["Open Garmin Connect. Tap More, then Settings, then Connected Apps, then Apple Health.", "If Apple Health isn't listed there, open the Health app instead: your picture at top right, Apps, Connect."],
            "Turn on every category and tap Allow.",
            ["Sync your watch once.", "Garmin sends steps, heart rate, sleep, calories and workouts. It only backfills about two weeks."],
          ]} /></section>
        <section className="panel"><h2 className="head">2. Withings into Apple Health</h2>
          <Steps items={[
            "Open the Withings app. Tap Profile, then the gear, then Export health data to Apple Health.",
            "Allow Weight and Body Fat Percentage.",
            ["After you weigh in, open the Withings app once.", "Withings only passes the reading to Apple Health when its app is opened."],
          ]} /></section>
        <section className="panel"><h2 className="head">3. Strava: leave it out</h2>
          <Steps items={[
            ["In Strava, tap You, the gear, Manage Apps and Devices, Health. Make sure Send to Health is off.", "Your Garmin already sends each workout to Apple Health. If Strava sends it too, every workout shows up twice."],
          ]} /></section>
        <section className="panel"><h2 className="head">4. Tell Apple Health which source wins</h2>
          <Steps items={[
            ["Open Health. Tap Browse, Activity, Steps, then Data Sources & Access at the bottom. Tap Edit and drag Connect to the top.", "Your phone counts steps too. This keeps the watch's count as the one that's used."],
          ]} /></section>
        </>}
        <section className="panel"><h2 className="head">{boss ? "5" : "2"}. Health Auto Export sends it here</h2>
          <p className="small mute" style={{ marginTop: 6 }}>Install Health Auto Export on your iPhone and start Premium. You'll make two automations, because each one carries a single kind of data.</p>
          <h3 className="head" style={{ fontSize: 16, marginTop: 16 }}>Automation one: health numbers</h3>
          <Steps items={[
            "Automations tab, new automation. Name it Hub metrics. Automation Type: REST API.",
            ["URL:", url],
            [`Add a header. Name: Authorization. Value: the word Bearer, a space, then your ${boss ? "INGEST_TOKEN" : "sync key"}.`, boss ? "It's the same long string you saved in Vercel." : "Make the key on this page first."],
            ["Data Type: Health Metrics. Select: Step Count, Active Energy, Resting Energy, Resting Heart Rate, Heart Rate Variability, Weight, Body Fat Percentage, Sleep Analysis, VO2 Max, Apple Exercise Time.", ""],
            ["Export Format: JSON. Period: Default. Aggregation: Days.", "Days matters. Without it the app sends minute-by-minute data and the totals come out wrong."],
            "Sync Cadence: 1 hour. Turn the automation on and tap Update.",
          ]} />
          <h3 className="head" style={{ fontSize: 16, marginTop: 16 }}>Automation two: workouts</h3>
          <Steps items={[
            "New automation. Name it Hub workouts. Same type, same URL, same Authorization header.",
            ["Data Type: Workouts. Turn Include Workout Metadata off.", "The hub only needs each workout's time, distance, heart rate and calories."],
            "Export Format: JSON. Period: Default. Sync Cadence: 1 hour. Turn it on and tap Update.",
          ]} />
          <h3 className="head" style={{ fontSize: 16, marginTop: 16 }}>Make it run on its own</h3>
          <Steps items={[
            ["On your Home Screen, add the Auto Export widget, the one called Automations. Add it twice and set one to each automation.", "iOS only lets the app sync in the background through these widgets, and only while the phone is unlocked."],
            ["Test it: open each automation and tap Manual Export.", "Then check Last health sync on this page. It should show a time from the last minute."],
          ]} /></section>
      </div>
    </div>
  </main>);
}
