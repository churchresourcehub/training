"use client";
import { usePathname } from "next/navigation";
import { Camera } from "./icons";
const P = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
type Sub = { href: string; label: string; also?: string[] };
const TABS: { href: string; label: string; tint: string; icon: React.ReactNode; subs: Sub[] }[] = [
  { href: "/", label: "Health", tint: "var(--fuel)", icon: <svg viewBox="0 0 24 24" {...P}><path d="M12 20S4 15 4 9.2A4.2 4.2 0 0112 7a4.2 4.2 0 018 2.2C20 15 12 20 12 20z" /><path d="M7 12h2.5l1.5-2.5 2 4 1.3-1.5H17" /></svg>,
    subs: [{ href: "/", label: "Today", also: ["/enter"] }, { href: "/log", label: "Food", also: ["/settings"] }, { href: "/history", label: "History", also: ["/day"] }, { href: "/measure", label: "Measure" }, { href: "/setup", label: "Sync" }] },
  { href: "/workouts", label: "Workouts", tint: "var(--bike)", icon: <svg viewBox="0 0 24 24" {...P}><path d="M3 10v4M6.5 7v10M17.5 7v10M21 10v4M6.5 12h11" /></svg>, subs: [] },
  { href: "/meals", label: "Meals", tint: "var(--run)", icon: <svg viewBox="0 0 24 24" {...P}><path d="M7 3v7M4.5 3v4.5a2.5 2.5 0 005 0V3M7 10v11M17 13V3c-2.5 1-3.5 4-3.5 7.5V13H17zM17 13v8" /></svg>,
    subs: [{ href: "/meals", label: "This week" }, { href: "/meals/recipes", label: "Recipes" }, { href: "/meals/groceries", label: "Groceries" }] },
  { href: "/challenges", label: "Challenges", tint: "var(--rest)", icon: <svg viewBox="0 0 24 24" {...P}><path d="M8 4h8v6a4 4 0 01-8 0zM8 6H4.5c0 3 1.2 5 3.8 5M16 6h3.5c0 3-1.2 5-3.8 5M12 14v4M8.5 20.5h7" /></svg>, subs: [] },
];
const WASH = [["#ffb185", "#ffb3b8"], ["#ffd08a", "#ffc3a3"], ["#b9e8a8", "#d8efb8"], ["#c3b4ff", "#e3c1f5"]]; // each section has its own daylight
const BARS = [15, 7, 9, 6, 10, 5, 4];
export function Mark() { return <svg className="mark-m" viewBox="0 0 26 18" aria-hidden="true">{BARS.map((h, i) => <rect key={i} x={i * 3.7} y={17 - h} width="2.6" height={h} rx="1.3" fill={i ? "currentColor" : "var(--bike)"} opacity={i ? 0.4 : 1} />)}</svg>; }
export function Brand() { return <a href="/" className="brand"><Mark />Monday</a>; }
const under = (path: string, h: string) => path === h || path.startsWith(h + "/");

export default function Nav({ name, color }: { name: string; color: string }) {
  const path = usePathname();
  if (path.startsWith("/login") || path.startsWith("/join")) return <div className="wash" />;
  const you = under(path, "/you");
  const tab = you ? null : TABS.slice(1).find((t) => under(path, t.href)) || TABS[0];
  // the most specific match wins, so /meals/recipes lights Recipes and not This week
  const sub = tab?.subs.filter((s) => (s.href === "/" ? path === "/" : under(path, s.href)) || s.also?.some((a) => under(path, a))).sort((a, b) => b.href.length - a.href.length)[0];
  const wash = tab ? WASH[TABS.indexOf(tab)] : WASH[0];
  return (<>
    <div className="wash" style={{ "--wash-a": `light-dark(${wash[0]},transparent)`, "--wash-b": `light-dark(${wash[1]},transparent)` } as React.CSSProperties} />
    <header className="topbar"><Brand />
      <nav className="topnav" aria-label="Sections">{TABS.map((t) => <a key={t.href} href={t.href} className={"nav" + (t === tab ? " on" : "")} style={{ "--tint": t.tint } as React.CSSProperties} aria-current={t === tab ? "page" : undefined}>{t.label}</a>)}</nav>
      <a href="/you" className={"face" + (you ? " on" : "")} style={{ background: color }} aria-label="You and your settings">{(name || "?").slice(0, 1).toUpperCase()}</a>
    </header>
    {tab?.subs.length ? <nav className="subnav" aria-label={tab.label}>{tab.subs.map((s) => <a key={s.href} href={s.href} className={"sub" + (s === sub ? " on" : "")} aria-current={s === sub ? "page" : undefined}>{s.label}</a>)}</nav> : null}
    <nav className="tabbar" aria-label="Sections">
      {TABS.map((t) => <a key={t.href} href={t.href} className={"tab" + (t === tab ? " on" : "")} style={{ "--tint": t.tint } as React.CSSProperties} aria-current={t === tab ? "page" : undefined}>{t.icon}{t.label}</a>)}
    </nav>
    {tab === TABS[0] && path !== "/log" && path !== "/setup" && path !== "/enter" ? <a href="/log" className="fab" aria-label="Log food with a photo"><Camera /></a> : null}
  </>);
}
