import { NextResponse, type NextRequest } from "next/server";
import { OPEN, readCookie } from "./lib/auth";
const PUBLIC = [/^\/login$/, /^\/api\/login$/, /^\/join\//, /^\/api\/join$/, /^\/api\/ingest$/, /^\/_next\//, /^\/favicon\.ico$/, /^\/icon/, /^\/apple-icon/, /^\/manifest\.webmanifest$/, /^\/sw\.js$/];
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (OPEN || PUBLIC.some((r) => r.test(pathname))) return NextResponse.next();
  if (!process.env.PASSWORD) return pathname === "/setup" ? NextResponse.next() : NextResponse.redirect(new URL("/setup", req.url));
  if (await readCookie(req.cookies.get("hub")?.value)) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  return NextResponse.redirect(new URL("/login", req.url));
}
export const config = { matcher: ["/((?!_next/static|_next/image).*)"] };
