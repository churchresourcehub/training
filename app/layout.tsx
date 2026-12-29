import { APP } from "@/lib/brand";
import "./globals.css";
import Nav from "./nav";
import { cookies } from "next/headers";
import { readCookie, OPEN } from "@/lib/auth";
import { loadPeople, shade } from "@/lib/people";
export const metadata = { title: APP, appleWebApp: { capable: true, title: APP, statusBarStyle: "default" as const } };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" as const, themeColor: [{ media: "(prefers-color-scheme: light)", color: "#eceff8" }, { media: "(prefers-color-scheme: dark)", color: "#12152a" }] };
export default async function Root({ children }: { children: React.ReactNode }) {
  // Only decorates the top bar. Pages do their own sign-in check before they read anything.
  const jar = await cookies(), look = jar.get("look")?.value;
  const id = (await readCookie(jar.get("hub")?.value))?.id || (OPEN ? "owner" : null);
  const p = id ? (await loadPeople().catch(() => [])).find((x) => x.id === id) : null;
  return (<html lang="en" data-theme={look === "light" || look === "dark" ? look : undefined} suppressHydrationWarning><body><Nav name={p?.name || ""} color={shade(p?.color || "#74e3a0")} />{children}</body></html>);
}
