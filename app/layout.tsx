import "./globals.css";
export const metadata = { title: "Health Hub", appleWebApp: { capable: true, title: "Health", statusBarStyle: "default" } };
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#2f6f5e" };
export default function Root({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body>
    <nav className="top"><b>Health Hub</b><a href="/">Dashboard</a><a href="/log">Food</a><a href="/settings">Settings</a><a href="/setup">Setup</a></nav>
    {children}
  </body></html>);
}
