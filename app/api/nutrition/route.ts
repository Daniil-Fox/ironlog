import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sessionUserId } from "@/lib/auth";

export async function GET() {
  try {
    const id = await sessionUserId();
    const u = id ? await prisma.user.findUnique({ where: { id } }) : null;
    return NextResponse.json({ nutrition: u?.nutrition ?? null });
  } catch {
    return NextResponse.json({ nutrition: null });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const id = await sessionUserId();
    if (!id) return NextResponse.json({ error: "Нужен вход" }, { status: 401 });
    const raw = await req.text();
    if (raw.length > 3_000_000) return NextResponse.json({ error: "Слишком большой дневник" }, { status: 413 });
    const b = JSON.parse(raw);
    await prisma.user.update({ where: { id }, data: { nutrition: b.nutrition ?? undefined } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Не удалось сохранить. Выполни миграцию БД." }, { status: 500 });
  }
}
