import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/server/lib/prisma";
import { COOKIE, signSession } from "@/server/auth/session";

export async function GET(req: NextRequest) {
  const base = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin, q = req.nextUrl.searchParams;
  const fail = (c: string) => NextResponse.redirect(new URL(`/?auth=${c}`, base));
  const code = q.get("code");
  if (!code || q.get("state") !== req.cookies.get("ironlog_state")?.value) return fail("state");
  try {
    const tok = await fetch("https://oauth.yandex.ru/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "authorization_code", code, client_id: process.env.YANDEX_CLIENT_ID!, client_secret: process.env.YANDEX_CLIENT_SECRET! }),
    }).then(r => r.json());
    if (!tok.access_token) return fail("token");
    const info = await fetch("https://login.yandex.ru/info?format=json", { headers: { Authorization: `OAuth ${tok.access_token}` } }).then(r => r.json());
    if (!info.id) return fail("profile");
    const data = {
      name: String(info.display_name || info.real_name || "Яндекс").slice(0, 120),
      image: info.default_avatar_id && !info.is_avatar_empty ? `https://avatars.yandex.net/get-yapic/${info.default_avatar_id}/islands-50` : null,
    };
    const found = await prisma.user.findFirst({ where: { provider: "yandex", providerId: String(info.id) } });
    const user = found
      ? await prisma.user.update({ where: { id: found.id }, data })
      : await prisma.user.create({ data: { ...data, provider: "yandex", providerId: String(info.id), email: info.default_email ?? null } });
    const res = NextResponse.redirect(new URL("/", base));
    res.cookies.set(COOKIE, signSession(user.id), { httpOnly: true, sameSite: "lax", maxAge: 30 * 86400, path: "/", secure: process.env.NODE_ENV === "production" });
    res.cookies.delete("ironlog_state");
    return res;
  } catch (e) {
    console.error("yandex auth", e);
    return fail("error");
  }
}
