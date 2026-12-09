import { NextResponse } from "next/server";
import { prisma } from "@/server/lib/prisma";

export async function GET() {
  try {
    const programs = await prisma.program.findMany({
      include: { workouts: { orderBy: { order: "asc" }, include: { exercises: { orderBy: { order: "asc" } } } } },
      orderBy: { title: "asc" }
    });
    return NextResponse.json(programs);
  } catch {
    return NextResponse.json({ error: "Database is not ready. Configure DATABASE_URL and run migrations." }, { status: 503 });
  }
}
