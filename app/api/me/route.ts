import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sessionUserId } from "@/lib/auth";

const authOk = () => !!(process.env.YANDEX_CLIENT_ID && process.env.YANDEX_CLIENT_SECRET);

export async function GET() {
  try {
    const id = await sessionUserId();
    const u = id ? await prisma.user.findUnique({ where: { id } }) : null;
    return NextResponse.json({ authOk: authOk(), user: u ? { name: u.name, image: u.image } : null, profile: u?.profile ?? null, settings: u?.settings ?? null });
  } catch {
    return NextResponse.json({ authOk: authOk(), user: null, profile: null, settings: null });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const id = await sessionUserId();
    if (!id) return NextResponse.json({ error: "Нужен вход" }, { status: 401 });
    const b = await req.json();
    await prisma.user.update({ where: { id }, data: { profile: b.profile ?? undefined, settings: b.settings ?? undefined } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Не удалось сохранить профиль. Выполни миграцию БД." }, { status: 500 });
  }
}
