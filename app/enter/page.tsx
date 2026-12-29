import { today } from "@/lib/dates";
import { myId } from "@/lib/people";
import { Enter } from "./form";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  await myId(); const t = today(), d = (await searchParams).d || "";
  return (<main className="shell" style={{ maxWidth: 640 }}>
    <div className="dayhead"><div><h1>Add by hand</h1><div className="when">Fill in what you have and leave the rest blank. If your phone syncs the same number later, the phone's wins.</div></div></div>
    <Enter today={t} date={/^\d{4}-\d{2}-\d{2}$/.test(d) && d <= t ? d : t} /></main>);
}
