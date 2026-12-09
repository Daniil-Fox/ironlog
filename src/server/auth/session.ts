import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { prisma } from "../lib/prisma";

export const COOKIE = "ironlog_session";
const DEV_SECRET = "dev-only-secret-not-for-production-use-0123456789";
const PLACEHOLDERS = new Set(["replace-with-a-long-random-secret", "dev-secret-change-me", "changeme", ""]);

// Секрет подписи сессий. В production обязателен и должен быть длинным и не шаблонным; в разработке допускается локальный запасной вариант.
export function authSecret(): string {
  const s = (process.env.AUTH_SECRET ?? "").trim();
  if (process.env.NODE_ENV === "production") {
    if (PLACEHOLDERS.has(s) || s.length < 32) throw new Error("AUTH_SECRET не задан или слишком слабый: нужна случайная строка от 32 символов (например, `openssl rand -base64 48`).");
    return s;
  }
  return PLACEHOLDERS.has(s) || s.length < 32 ? DEV_SECRET : s;
}

const mac = (v: string) => createHmac("sha256", authSecret()).update(v).digest("base64url");

export const signSession = (userId: string) => { const v = `${userId}.${Date.now() + 30 * 864e5}`; return `${v}.${mac(v)}`; };

export async function sessionUserId(): Promise<string | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const i = raw.lastIndexOf(".");
  if (i < 1) return null;
  const v = raw.slice(0, i), a = Buffer.from(raw.slice(i + 1)), b = Buffer.from(mac(v));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const [id, exp] = v.split(".");
  return Number(exp) > Date.now() ? id : null;
}

// Текущий пользователь из подписанной сессии. Без входа возвращает null: общего «гостевого» пользователя на сервере больше нет,
// гость работает только локально в браузере.
export async function currentUser() {
  const id = await sessionUserId();
  return id ? prisma.user.findUnique({ where: { id } }) : null;
}
