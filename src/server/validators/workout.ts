import { z } from "zod";

const date = z.string().refine(v => !Number.isNaN(Date.parse(v)), "Некорректная дата");
const setSchema = z.object({
  setType: z.enum(["working", "warmup"]).optional(),
  weight: z.number().finite().min(0).max(2000),
  reps: z.number().finite().min(0).max(1000),
  completed: z.boolean().optional(),
});
const exerciseSchema = z.object({
  name: z.string().trim().min(1).max(160),
  exerciseOrder: z.number().int().min(0).max(1000).optional(),
  note: z.string().max(2000).nullish(),
  sets: z.array(setSchema).max(60),
});

// Завершённая тренировка от клиента. sessionKey уникален в пределах владельца.
export const workoutInput = z.object({
  sessionKey: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(160),
  programSlug: z.string().max(80).optional(),
  note: z.string().max(4000).nullish(),
  startedAt: date.optional(),
  finishedAt: date.nullish().refine(v => v == null || !Number.isNaN(Date.parse(v)), "Некорректная дата"),
  exercises: z.array(exerciseSchema).max(100),
});
export type WorkoutInput = z.infer<typeof workoutInput>;
