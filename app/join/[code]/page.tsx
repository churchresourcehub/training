import { APP } from "@/lib/brand";
import { Brand } from "../../nav";
import { byInvite } from "@/lib/people";
import { EVERYTHING } from "@/lib/share";
import { ShareList } from "../../share-list";
export const dynamic = "force-dynamic";
export const metadata = { title: `Join ${APP}`, referrer: "no-referrer" as const, robots: { index: false } };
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
        <p className="head" style={{ fontSize: 17 }}>What friends can see</p>
        <p className="small mute" style={{ marginTop: 6 }}>Friends are everyone who has joined this group. These start on. Turn off anything you'd rather keep to yourself. You can change them any time, and turning one off hides past days too.</p>
        <ShareList share={EVERYTHING} />
        <p className="small mute" style={{ marginTop: 12 }}>Whatever you hide here is hidden in the app. Whoever runs {APP} also runs the storage it lives in, so they could open those files if they went looking.</p>
        <p className="small mute" style={{ marginTop: 8 }}>{APP} will ask before it sends any photo or number to an AI service. You can delete your account and data from the You page.</p>
      </div>}
      <div className="row-btns" style={{ marginTop: 0 }}><button className="btn go">{p.joined ? "Set password" : "Join and share these"}</button></div>
    </form>
  </main>);
}
