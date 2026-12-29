"use client";
import { APP } from "@/lib/brand";
import { usePathname } from "next/navigation";
import { Camera } from "./icons";
const P = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
type Sub = { href: string; label: string; also?: string[] };
const TABS: { href: string; label: string; icon: React.ReactNode; subs: Sub[] }[] = [
  { href: "/", label: "Health", icon: <svg viewBox="0 0 24 24" {...P}><path d="M6 17a6 6 0 0112 0M3 20.5h18M12 4v3M4.6 8.6l2 1.8M19.4 8.6l-2 1.8" /></svg>,
    subs: [{ href: "/", label: "Today", also: ["/enter"] }, { href: "/log", label: "Food", also: ["/settings"] }, { href: "/history", label: "History", also: ["/day"] }, { href: "/measure", label: "Measure" }, { href: "/setup", label: "Sync" }] },
  { href: "/workouts", label: "Workouts", icon: <svg viewBox="0 0 24 24" {...P}><path d="M3 10v4M6.5 7v10M17.5 7v10M21 10v4M6.5 12h11" /></svg>, subs: [] },
  { href: "/meals", label: "Meals", icon: <svg viewBox="0 0 24 24" {...P}><path d="M7 3v7M4.5 3v4.5a2.5 2.5 0 005 0V3M7 10v11M17 13V3c-2.5 1-3.5 4-3.5 7.5V13H17zM17 13v8" /></svg>,
    subs: [{ href: "/meals", label: "This week" }, { href: "/meals/recipes", label: "Recipes" }, { href: "/meals/groceries", label: "Groceries" }] },
  { href: "/challenges", label: "Challenges", icon: <svg viewBox="0 0 24 24" {...P}><path d="M8 4h8v6a4 4 0 01-8 0zM8 6H4.5c0 3 1.2 5 3.8 5M16 6h3.5c0 3-1.2 5-3.8 5M12 14v4M8.5 20.5h7" /></svg>, subs: [] },
];
export function Mark() { return <svg className="mark-m" viewBox="4 4 24 21" aria-hidden="true"><path d="M8 20a8 8 0 0116 0z" fill="var(--sun)" /><path d="M5 23.5h22" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /><path d="M16 5.5v3M7.2 9.2l2 2.1M24.8 9.2l-2 2.1" stroke="var(--sun)" strokeWidth="2.4" strokeLinecap="round" /></svg>; }
export function Brand() { return <a href="/" className="brand"><Mark />{APP}</a>; }
const under = (path: string, h: string) => path === h || path.startsWith(h + "/");

export default function Nav({ name, color }: { name: string; color: string }) {
  const path = usePathname();
  if (path.startsWith("/login") || path.startsWith("/join")) return null;
  const you = under(path, "/you");
  const tab = you ? null : TABS.slice(1).find((t) => under(path, t.href) || (t.href === "/challenges" && under(path, "/friends"))) || TABS[0];
  // the most specific match wins, so /meals/recipes lights Recipes and not This week
  const sub = tab?.subs.filter((s) => (s.href === "/" ? path === "/" : under(path, s.href)) || s.also?.some((a) => under(path, a))).sort((a, b) => b.href.length - a.href.length)[0];
  return (<>
    <header className="topbar"><Brand />
      <nav className="topnav" aria-label="Sections">{TABS.map((t) => <a key={t.href} href={t.href} className={"nav" + (t === tab ? " on" : "")} aria-current={t === tab ? "page" : undefined}>{t.label}</a>)}</nav>
      <a href="/you" className={"face" + (you ? " on" : "")} style={{ background: color }} aria-label="You and your settings">{(name || "?").slice(0, 1).toUpperCase()}</a>
    </header>
    {tab?.subs.length ? <nav className="subnav" aria-label={tab.label}>{tab.subs.map((s) => <a key={s.href} href={s.href} className={"sub" + (s === sub ? " on" : "")} aria-current={s === sub ? "page" : undefined}>{s.label}</a>)}</nav> : null}
    <nav className="tabbar" aria-label="Sections">
      {TABS.map((t) => <a key={t.href} href={t.href} className={"tab" + (t === tab ? " on" : "")} aria-current={t === tab ? "page" : undefined}>{t.icon}{t.label}</a>)}
    </nav>
    {tab === TABS[0] && path !== "/log" && path !== "/setup" && path !== "/enter" ? <a href="/log" className="fab" aria-label="Log food with a photo"><Camera /></a> : null}
  </>);
}
