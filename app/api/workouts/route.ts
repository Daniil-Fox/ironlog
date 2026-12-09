import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUser } from "@/lib/auth";

const MAX_EXERCISES = 100, MAX_SETS = 60, MAX_BODY = 1_000_000;
const num = (v: unknown, max: number) => (Number.isFinite(Number(v)) ? Math.min(max, Math.max(0, Number(v))) : 0);

export async function GET() {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Нужен вход" }, { status: 401 });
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
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Нужен вход" }, { status: 401 });

    const raw = await request.text();
    if (raw.length > MAX_BODY) return NextResponse.json({ error: "Слишком большой запрос." }, { status: 413 });
    let body: any;
    try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: "Некорректные данные тренировки." }, { status: 400 }); }
    if (!body.sessionKey || typeof body.sessionKey !== "string" || body.sessionKey.length > 120 || !body.title || !Array.isArray(body.exercises) || body.exercises.length > MAX_EXERCISES) {
      return NextResponse.json({ error: "Некорректные данные тренировки." }, { status: 400 });
    }

    const sets = body.exercises.flatMap((exercise: any, exerciseIndex: number) => {
      if (!exercise || typeof exercise.name !== "string" || !Array.isArray(exercise.sets)) return [];
      return exercise.sets.slice(0, MAX_SETS).map((set: any, order: number) => ({
        exerciseName: exercise.name.slice(0, 160),
        exerciseOrder: Number.isInteger(exercise.exerciseOrder) ? exercise.exerciseOrder : exerciseIndex,
        exerciseNote: typeof exercise.note === "string" ? exercise.note.slice(0, 2000) : null,
        setType: set.setType === "warmup" ? "warmup" : "working",
        weight: num(set.weight, 2000),
        reps: Math.round(num(set.reps, 1000)),
        completed: Boolean(set.completed),
        order,
      }));
    });

    const common = {
      title: String(body.title).slice(0, 160),
      programSlug: String(body.programSlug || "upper-lower").slice(0, 80),
      note: typeof body.note === "string" ? body.note.slice(0, 4000) : null,
      finishedAt: body.finishedAt ? new Date(body.finishedAt) : null,
    };
    // Ключ тренировки уникален только в пределах владельца: чужую запись изменить нельзя
    const workout = await prisma.workoutLog.upsert({
      where: { userId_sessionKey: { userId: user.id, sessionKey: body.sessionKey } },
      update: { ...common, sets: { deleteMany: {}, create: sets } },
      create: { ...common, sessionKey: body.sessionKey, userId: user.id, startedAt: body.startedAt ? new Date(body.startedAt) : new Date(), sets: { create: sets } },
    });
    return NextResponse.json({ id: workout.id, saved: true });
  } catch (error) {
    console.error("POST /api/workouts", error);
    return NextResponse.json({ error: "Не удалось сохранить тренировку." }, { status: 500 });
  }
}
