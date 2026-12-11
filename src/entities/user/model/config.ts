import type { Theme } from "@/shared/lib/theme";
import { LEVEL_NAMES } from "@/shared/constants/levels";

export type Goal = "strength" | "mass" | "endurance" | "fatloss";
export type Level = "beginner" | "amateur" | "advanced";
export type Profile = { sex: "m" | "f"; age: number; height: number; weight: number; goal: Goal; level: Level };
export type Cfg = { reps: Record<Goal, [number, number]>; sets: number; rest: number; step: number; safety: number; theme: Theme; budget: 1 | 2 | 3; meals: number; adj: number; game: { base: number }; names: string[]; desk: { cal: boolean; food: boolean } };

export const GOALS: Record<Goal, string> = { strength: "Сила", mass: "Масса", endurance: "Выносливость", fatloss: "Тонус / похудение" };
export const LEVELS: Record<Level, string> = { beginner: "Новичок", amateur: "Любитель", advanced: "Опытный" };
export const DEFAULT_CFG: Cfg = { reps: { strength: [6, 8], mass: [8, 12], endurance: [12, 15], fatloss: [10, 15] }, sets: 3, rest: 120, step: 2.5, safety: 85, theme: { preset: "lime" }, budget: 2, meals: 4, adj: 0, game: { base: 0 }, names: LEVEL_NAMES, desk: { cal: true, food: true } };
export const DEFAULT_PROFILE: Profile = { sex: "m", age: 25, height: 175, weight: 75, goal: "strength", level: "amateur" };

// Вошедший пользователь (для отображения)
export type Me = { name: string | null; image: string | null };
