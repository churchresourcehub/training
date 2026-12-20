import { Brand } from "../nav";
export default async function Login({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const sp = await searchParams;
  return (<main className="center">
    <Brand />
    <h1 className="bib" style={{ fontSize: 64, marginTop: 26 }}>Swim. Ride. Run. Eat. Sleep.</h1>
    <form method="post" action="/api/login" style={{ marginTop: 26 }}>
      <label>Password<input type="password" name="password" autoComplete="current-password" autoFocus /></label>
      <div className="row-btns"><button className="btn go">Sign in</button></div>
      {sp.e ? <p className="warn small" style={{ marginTop: 10 }}>That password didn't match. Try again.</p> : null}
    </form>
  </main>);
}
