import { NextResponse, type NextRequest } from "next/server";
import { tokenFor } from "./lib/auth";
const DEMO = process.env.NODE_ENV !== "production" && (process.env.HUB_DEMO === "1" || !!process.env.HUB_LOCAL_DIR);
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (DEMO) return NextResponse.next();
  if (pathname.startsWith("/login") || pathname.startsWith("/api/login") || pathname.startsWith("/api/ingest") || pathname.startsWith("/_next") || pathname === "/favicon.ico" || pathname.startsWith("/icon")) return NextResponse.next();
  const pw = process.env.PASSWORD;
  if (!pw) return pathname === "/setup" ? NextResponse.next() : NextResponse.redirect(new URL("/setup", req.url));
  const ok = req.cookies.get("hub")?.value === (await tokenFor(pw));
  if (ok) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  return NextResponse.redirect(new URL("/login", req.url));
}
export const config = { matcher: ["/((?!_next/static|_next/image).*)"] };
