import { Brand } from "../../nav";
import { byInvite } from "@/lib/people";
export const dynamic = "force-dynamic";
export const metadata = { title: "Join Monday", referrer: "no-referrer" as const, robots: { index: false } };
export default async function Join({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ e?: string }> }) {
  const { code } = await params, sp = await searchParams, p = await byInvite(code);
  if (!p) return (<main className="center"><Brand /><h1 style={{ fontSize: 38, fontWeight: 700, lineHeight: 1.08, letterSpacing: "-.022em", marginTop: 26 }}>This link has run out.</h1>
    <p className="mute" style={{ marginTop: 16 }}>Invite links work once and last two weeks. Ask for a new one, or <a className="link" href="/login">sign in</a> if you already joined.</p></main>);
  return (<main className="center" style={{ marginTop: "7vh", paddingBottom: 60 }}>
    <Brand />
    <h1 style={{ fontSize: 38, fontWeight: 700, lineHeight: 1.08, letterSpacing: "-.022em", marginTop: 26 }}>{p.joined ? "Welcome back" : "Welcome"}, {p.name}.</h1>
    <form method="post" action="/api/join" style={{ marginTop: 24, display: "grid", gap: 14 }}>
      <input type="hidden" name="code" value={code} /><input type="hidden" name="username" autoComplete="username" value={p.name} />
      <label>Choose a password, 8 characters or more<input type="password" name="password" autoComplete="new-password" minLength={8} required /></label>
      {sp.e ? <p className="warn small" role="alert">That password was too short.</p> : null}
      {p.joined ? null : <div className="panel" style={{ padding: 16 }}>
        <p className="head" style={{ fontSize: 16 }}>What the group sees in Challenges</p>
        <label className="check"><input type="checkbox" name="steps" defaultChecked />My step counts</label>
        <label className="check"><input type="checkbox" name="workouts" defaultChecked />How many workouts I did and how long they were</label>
        <p className="small mute" style={{ marginTop: 12 }}>Your weight, food, sleep and heart rate never show to anyone else in the app. Whoever runs Monday also runs the storage it lives in, so they could open those files if they went looking.</p>
        <p className="small mute" style={{ marginTop: 8 }}>Food photos, and any day you ask Monday to explain, go to Claude to be read.</p>
      </div>}
      <div className="row-btns" style={{ marginTop: 0 }}><button className="btn go">{p.joined ? "Set password" : "Join"}</button></div>
    </form>
  </main>);
}
