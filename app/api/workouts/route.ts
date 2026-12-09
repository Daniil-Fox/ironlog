import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveUser } from "@/lib/auth";


export async function GET() {
  try {
    const user = await resolveUser(false);
    if (!user) return NextResponse.json([]);
    const workouts = await prisma.workoutLog.findMany({
      where: { userId: user.id },
      orderBy: { startedAt: "desc" },
      take: 50,
      include: { sets: { orderBy: [{ exerciseOrder: "asc" }, { order: "asc" }] } },
    });
    return NextResponse.json(workouts);
  } catch (error) {
    console.error("GET /api/workouts", error);
    return NextResponse.json({ error: "Не удалось загрузить историю тренировок." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.sessionKey || typeof body.sessionKey !== "string" || !body.title || !Array.isArray(body.exercises)) {
      return NextResponse.json({ error: "Некорректные данные тренировки." }, { status: 400 });
    }

    const user = await resolveUser(true);

    const sets = body.exercises.flatMap((exercise: any, exerciseIndex: number) => {
      if (!exercise || typeof exercise.name !== "string" || !Array.isArray(exercise.sets)) return [];
      return exercise.sets.map((set: any, order: number) => ({
        exerciseName: exercise.name.slice(0, 160),
        exerciseOrder: Number.isInteger(exercise.exerciseOrder) ? exercise.exerciseOrder : exerciseIndex,
        exerciseNote: typeof exercise.note === "string" ? exercise.note.slice(0, 2000) : null,
        setType: set.setType === "warmup" ? "warmup" : "working",
        weight: Number.isFinite(Number(set.weight)) ? Math.max(0, Number(set.weight)) : 0,
        reps: Number.isInteger(Number(set.reps)) ? Math.max(0, Number(set.reps)) : 0,
        completed: Boolean(set.completed),
        order,
      }));
    });

    const workout = await prisma.workoutLog.upsert({
      where: { sessionKey: body.sessionKey },
      update: {
        title: String(body.title).slice(0, 160),
        programSlug: String(body.programSlug || "upper-lower").slice(0, 80),
        note: typeof body.note === "string" ? body.note.slice(0, 4000) : null,
        finishedAt: body.finishedAt ? new Date(body.finishedAt) : null,
        sets: { deleteMany: {}, create: sets },
      },
      create: {
        sessionKey: body.sessionKey,
        userId: user.id,
        title: String(body.title).slice(0, 160),
        programSlug: String(body.programSlug || "upper-lower").slice(0, 80),
        note: typeof body.note === "string" ? body.note.slice(0, 4000) : null,
        startedAt: body.startedAt ? new Date(body.startedAt) : new Date(),
        finishedAt: body.finishedAt ? new Date(body.finishedAt) : null,
        sets: { create: sets },
      },
    });
    return NextResponse.json({ id: workout.id, saved: true });
  } catch (error) {
    console.error("POST /api/workouts", error);
    return NextResponse.json({ error: "Не удалось сохранить тренировку. Проверь миграцию базы данных." }, { status: 500 });
  }
}
