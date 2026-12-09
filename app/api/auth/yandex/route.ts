import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";

export async function GET(req: NextRequest) {
  const base = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin, id = process.env.YANDEX_CLIENT_ID;
  if (!id) return NextResponse.redirect(new URL("/?auth=not-configured", base));
  const state = randomBytes(16).toString("hex");
  const url = new URL("https://oauth.yandex.ru/authorize");
  url.search = new URLSearchParams({ response_type: "code", client_id: id, redirect_uri: `${base}/api/auth/yandex/callback`, state }).toString();
  const res = NextResponse.redirect(url);
  res.cookies.set("ironlog_state", state, { httpOnly: true, sameSite: "lax", maxAge: 600, path: "/", secure: process.env.NODE_ENV === "production" });
  return res;
}
