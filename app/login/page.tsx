export default async function Login({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const sp = await searchParams;
  return (<main className="wrap" style={{ maxWidth: 380 }}>
    <h1>Health Hub</h1>
    <form method="post" action="/api/login" className="card" style={{ marginTop: 14 }}>
      <input type="password" name="password" placeholder="Password" autoComplete="current-password" autoFocus />
      <button className="btn primary" style={{ marginTop: 10, width: "100%" }}>Sign in</button>
      {sp.e ? <p style={{ color: "var(--warn)" }}>That password didn't match.</p> : null}
    </form>
  </main>);
}
