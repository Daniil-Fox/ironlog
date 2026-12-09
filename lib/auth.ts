import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const COOKIE = "ironlog_session";
const DEMO_EMAIL = "local-demo@ironlog.local";
const mac = (v: string) => createHmac("sha256", process.env.AUTH_SECRET || "dev-secret-change-me").update(v).digest("base64url");

export const signSession = (userId: string) => { const v = `${userId}.${Date.now() + 30 * 864e5}`; return `${v}.${mac(v)}`; };

export async function sessionUserId(): Promise<string | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const i = raw.lastIndexOf("."), v = raw.slice(0, i), a = Buffer.from(raw.slice(i + 1)), b = Buffer.from(mac(v));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const [id, exp] = v.split(".");
  return Number(exp) > Date.now() ? id : null;
}

// Авторизованный пользователь; без входа — локальный гостевой профиль (только для личного использования)
export async function resolveUser(create: boolean) {
  const id = await sessionUserId();
  if (id) { const u = await prisma.user.findUnique({ where: { id } }); if (u) return u; }
  return create
    ? prisma.user.upsert({ where: { email: DEMO_EMAIL }, update: {}, create: { email: DEMO_EMAIL, name: "Локальный профиль", provider: "local" } })
    : prisma.user.findUnique({ where: { email: DEMO_EMAIL } });
}
