import { NextResponse } from "next/server";
import { tokenFor } from "@/lib/auth";
export async function POST(req: Request) {
  const form = await req.formData();
  const pw = String(form.get("password") || "");
  const real = process.env.PASSWORD;
  if (!real || pw !== real) return NextResponse.redirect(new URL("/login?e=1", req.url), 303);
  const res = NextResponse.redirect(new URL("/", req.url), 303);
  res.cookies.set("hub", await tokenFor(real), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  return res;
}
