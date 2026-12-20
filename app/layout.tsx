import "./globals.css";
import Nav from "./nav";
export const metadata = { title: "Health Hub", appleWebApp: { capable: true, title: "Health Hub", statusBarStyle: "black-translucent" as const } };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" as const, themeColor: "#07131f" };
export default function Root({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body><Nav />{children}</body></html>);
}
