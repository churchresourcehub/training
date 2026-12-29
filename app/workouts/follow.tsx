"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export function Follow({ on }: { on: boolean }) {
  const router = useRouter(), [busy, setBusy] = useState(false);
  return <div className="row-btns" style={{ marginTop: on ? 12 : 0 }}><button className={"btn sm" + (on ? "" : " go")} disabled={busy} onClick={async () => { setBusy(true); await fetch("/api/settings", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ followPlan: !on }) }); setBusy(false); router.refresh(); }}>{on ? "Stop following" : "Follow this plan"}</button></div>;
}
