import { prisma } from "../lib/prisma";

export type SetData = { exerciseName: string; exerciseOrder: number; exerciseNote: string | null; setType: string; weight: number; reps: number; completed: boolean; order: number };
export type WorkoutData = { title: string; programSlug: string; note: string | null; startedAt: Date; finishedAt: Date | null };

export const workoutRepository = {
  listByUser: (userId: string, take: number) =>
    prisma.workoutLog.findMany({ where: { userId }, orderBy: { startedAt: "desc" }, take, include: { sets: { orderBy: [{ exerciseOrder: "asc" }, { order: "asc" }] } } }),
  // Ключ тренировки уникален только в пределах владельца: чужую запись изменить нельзя
  upsert: (userId: string, sessionKey: string, data: WorkoutData, sets: SetData[]) =>
    prisma.workoutLog.upsert({
      where: { userId_sessionKey: { userId, sessionKey } },
      update: { title: data.title, programSlug: data.programSlug, note: data.note, finishedAt: data.finishedAt, sets: { deleteMany: {}, create: sets } },
      create: { ...data, sessionKey, userId, sets: { create: sets } },
      select: { id: true },
    }),
};
