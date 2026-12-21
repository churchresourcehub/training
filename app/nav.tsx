"use client";
import { usePathname } from "next/navigation";
import { Camera } from "./icons";
const P = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const TABS = [
  { href: "/", label: "Today", icon: <svg viewBox="0 0 24 24" {...P}><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" /></svg> },
  { href: "/plan", label: "Plan", icon: <svg viewBox="0 0 24 24" {...P}><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M4 10h16M9 3v4M15 3v4" /></svg> },
  { href: "/history", label: "History", icon: <svg viewBox="0 0 24 24" {...P}><path d="M4 19V5M4 19h16M8 15l3.5-4 3 2.5L19 8" /></svg> },
  { href: "/log", label: "Food", icon: <svg viewBox="0 0 24 24" {...P}><path d="M4 11h16a8 8 0 01-16 0zM8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4" /></svg> },
  { href: "/setup", label: "Setup", icon: <svg viewBox="0 0 24 24" {...P}><path d="M5 7h9M18 7h1M5 17h1M10 17h9" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></svg> },
];
export function Brand() { return <a href="/" className="brand"><i><b style={{ background: "var(--swim)" }} /><b style={{ background: "var(--bike)" }} /><b style={{ background: "var(--run)" }} /></i>Health Hub</a>; }
export default function Nav() {
  const path = usePathname();
  if (path.startsWith("/login")) return null;
  const on = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  return (<>
    <header className="topbar"><Brand />
      {TABS.map((t) => <a key={t.href} href={t.href} className={"nav" + (on(t.href) || (t.href === "/history" && path.startsWith("/day")) ? " on" : "")}>{t.label}</a>)}
      <a className="cta" href="/log">Log food</a>
    </header>
    <nav className="tabbar" aria-label="Main">
      {TABS.slice(0, 2).map((t) => <a key={t.href} href={t.href} className={"tab" + (on(t.href) ? " on" : "")}>{t.icon}{t.label}</a>)}
      <a href="/log" className="tab-add" aria-label="Log food with a photo"><Camera /></a>
      {/* the camera button opens the food log, so Food has no tab of its own on a phone */}
      {[TABS[2], TABS[4]].map((t) => <a key={t.href} href={t.href} className={"tab" + (on(t.href) || (t.href === "/history" && path.startsWith("/day")) ? " on" : "")}>{t.icon}{t.label}</a>)}
    </nav>
  </>);
}
