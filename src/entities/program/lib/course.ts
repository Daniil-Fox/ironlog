import type { Cfg, Goal } from "@/entities/user";

// Перестройка программы после каждого 30-дневного курса: сдвиги к вашим настройкам зависят от цели и номера блока b (с нуля)
export function mergeCfg(c: Cfg, goal: Goal, b: number): Cfg {
  const d = {
    strength: { s: Math.min(2, b), r: -Math.min(3, b), t: 15 * Math.min(2, b) },
    mass: { s: Math.min(2, Math.floor((b + 1) / 2)), r: 0, t: 0 },
    endurance: { s: 0, r: Math.min(6, 2 * b), t: -Math.min(45, 15 * b) },
    fatloss: { s: Math.min(2, Math.floor(b / 2)), r: Math.min(3, b), t: -Math.min(30, 15 * b) },
  }[goal];
  const [lo, hi] = c.reps[goal];
  return { ...c, sets: Math.max(1, Math.min(8, c.sets + d.s)), rest: Math.max(30, Math.min(420, c.rest + d.t)), reps: { ...c.reps, [goal]: [Math.max(1, lo + d.r), Math.max(2, hi + d.r)] } };
}
