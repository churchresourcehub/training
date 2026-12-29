import { me, loadPeople, nameOf, shade } from "@/lib/people";
import { OWNER } from "@/lib/auth";
import { cookies } from "next/headers";
import { Look, Name, Sharing, Password, People } from "./forms";
export const dynamic = "force-dynamic";
export default async function You({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const p = await me(), sp = await searchParams, boss = p.id === OWNER, all = boss ? await loadPeople() : [];
  return (<main className="shell">
    <div className="dayhead"><div><h1>{p.name || "You"}</h1><div className="when">{sp.welcome ? "You're in. Two quick things and you're set." : "Your account and what you share."}</div></div></div>
    {sp.welcome ? <section className="panel nudge" style={{ marginBottom: 14 }}><div><h2 className="head">Start here</h2><p className="small mute" style={{ marginTop: 4 }}>Set your own calorie and protein targets, then connect your phone. No watch or paid app is fine too: you can type numbers in.</p></div>
      <div className="row-btns" style={{ marginTop: 0 }}><a className="btn go sm" href="/settings">Set targets</a><a className="btn sm" href="/setup">Connect phone</a><a className="btn sm" href="/enter">Type it in</a></div></section> : null}
    <div className="cols">
      <div>
        {boss ? <People people={all.map((x) => ({ id: x.id, name: nameOf(x), color: shade(x.color), kitchen: x.kitchen, state: x.id === OWNER ? "owner" : x.pass ? "in" : "invited" }))} /> : null}
        <section className="panel"><h2 className="head">What the group sees</h2><Sharing share={p.share} />
          <p className="small mute" style={{ marginTop: 12 }}>These two feed Challenges. Weight, food, sleep and heart rate never show to anyone else in the app.</p></section>
      </div>
      <div>
        <section className="panel"><h2 className="head">Look</h2><Look now={(await cookies()).get("look")?.value || "auto"} /></section>
        <section className="panel"><h2 className="head">Your name</h2><Name name={p.name} /></section>
        <section className="panel"><h2 className="head">Password</h2>{boss ? <p className="small mute" style={{ marginTop: 8 }}>Yours is the PASSWORD setting in Vercel. Changing it, or the sync token, signs everyone out. They sign back in with the same passwords.</p> : <Password />}</section>
        <section className="panel"><h2 className="head">On your phone</h2><p className="small mute" style={{ marginTop: 8 }}>In Safari, tap Share, then Add to Home Screen. Monday opens full screen like any other app.</p>
          <form method="post" action="/api/logout" className="row-btns"><button className="btn sm">Sign out</button></form></section>
      </div>
    </div>
  </main>);
}
