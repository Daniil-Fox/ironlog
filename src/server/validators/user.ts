import { z } from "zod";

const goal = z.enum(["strength", "mass", "endurance", "fatloss"]);

export const profileSchema = z.object({
  sex: z.enum(["m", "f"]),
  age: z.number().min(10).max(100),
  height: z.number().min(100).max(250),
  weight: z.number().min(20).max(400),
  goal,
  level: z.enum(["beginner", "amateur", "advanced"]),
});

const range = z.tuple([z.number().int().min(1).max(100), z.number().int().min(1).max(100)]);
const color = z.string().max(24);

// Настройки допускают неизвестные поля (совместимость с будущими версиями), известные — проверяются по диапазонам
export const settingsSchema = z.object({
  reps: z.object({ strength: range, mass: range, endurance: range, fatloss: range }),
  sets: z.number().int().min(1).max(20),
  rest: z.number().min(0).max(1800),
  step: z.number().min(0.1).max(50),
  safety: z.number().min(10).max(200),
  theme: z.object({ preset: z.string().max(30), custom: z.object({ bg: color, card: color, tx: color, ac: color }).optional() }),
  budget: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  meals: z.number().int().min(1).max(10),
  adj: z.number().min(-3000).max(3000),
  game: z.object({ base: z.number().min(0).max(1e8) }),
  names: z.array(z.string().max(60)).max(10),
  desk: z.object({ cal: z.boolean(), food: z.boolean() }),
}).passthrough();

export const meUpdate = z.object({ profile: profileSchema.nullish(), settings: settingsSchema.nullish() });
export type MeUpdate = z.infer<typeof meUpdate>;
