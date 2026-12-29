import { Brand } from "../nav";
export default async function Login({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const sp = await searchParams;
  return (<main className="center">
    <Brand />
    <h1 style={{ fontSize: 38, fontWeight: 700, lineHeight: 1.08, letterSpacing: "-.022em", marginTop: 26 }}>Every week starts over.</h1>
    <form method="post" action="/api/login" style={{ marginTop: 26, display: "grid", gap: 14 }}>
      <label>Your name<input type="text" name="name" autoComplete="username" autoCapitalize="words" autoFocus /></label>
      <label>Password<input type="password" name="password" autoComplete="current-password" /></label>
      <div className="row-btns" style={{ marginTop: 0 }}><button className="btn go">Sign in</button></div>
      {sp.e ? <p className="warn small" role="alert">{sp.e === "2" ? "Too many tries. Wait ten minutes and try again." : "That name and password didn't match. Try again."}</p> : null}
      <p className="small mute">New here? Open the invite link you were sent.</p>
    </form>
  </main>);
}
