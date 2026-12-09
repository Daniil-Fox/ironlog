import { workoutRepository, type SetData } from "../repositories/workout.repository";
import type { WorkoutInput } from "../validators/workout";

export const workoutService = {
  list: (userId: string) => workoutRepository.listByUser(userId, 50),

  async save(userId: string, input: WorkoutInput) {
    const sets: SetData[] = input.exercises.flatMap((e, ei) =>
      e.sets.map((s, order) => ({
        exerciseName: e.name,
        exerciseOrder: e.exerciseOrder ?? ei,
        exerciseNote: e.note ?? null,
        setType: s.setType ?? "working",
        weight: s.weight,
        reps: Math.round(s.reps),
        completed: Boolean(s.completed),
        order,
      })));
    const data = {
      title: input.title,
      programSlug: input.programSlug || "upper-lower",
      note: input.note ?? null,
      startedAt: input.startedAt ? new Date(input.startedAt) : new Date(),
      finishedAt: input.finishedAt ? new Date(input.finishedAt) : null,
    };
    return workoutRepository.upsert(userId, input.sessionKey, data, sets);
  },
};
