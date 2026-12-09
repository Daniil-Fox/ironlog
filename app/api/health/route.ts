import { NextResponse } from "next/server";
import { prisma } from "@/server/lib/prisma";

// Проверка реальной доступности БД; параметры подключения и тексты ошибок наружу не раскрываются
export async function GET() {
  let database: "up" | "down" | "not_configured" = "not_configured";
  if (process.env.DATABASE_URL) {
    try { await prisma.$queryRaw`SELECT 1`; database = "up"; } catch { database = "down"; }
  }
  const healthy = database !== "down";
  return NextResponse.json({ data: { status: healthy ? "ok" : "degraded", app: "IRON LOG", checks: { database } } }, { status: healthy ? 200 : 503 });
}
