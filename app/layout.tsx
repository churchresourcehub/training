import "./globals.css";
import Nav from "./nav";
import { cookies } from "next/headers";
import { readCookie, OPEN } from "@/lib/auth";
import { loadPeople } from "@/lib/people";
export const metadata = { title: "Monday", appleWebApp: { capable: true, title: "Monday", statusBarStyle: "black-translucent" as const } };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" as const, themeColor: "#07131f" };
export default async function Root({ children }: { children: React.ReactNode }) {
  // Only decorates the top bar. Pages do their own sign-in check before they read anything.
  const id = (await readCookie((await cookies()).get("hub")?.value))?.id || (OPEN ? "owner" : null);
  const p = id ? (await loadPeople().catch(() => [])).find((x) => x.id === id) : null;
  return (<html lang="en"><body><Nav name={p?.name || ""} color={p?.color || "#74e3a0"} />{children}</body></html>);
}
