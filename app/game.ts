import { MAX_LVL, type Cfg, type Goal } from "./personal";

// Силовой уровень: опыт (XP) копится за тренировки, упражнения и питание
export const need = (l: number) => 2500 + 500 * l;
export const T = (l: number) => { let s = 0; for (let i = 1; i < l; i++) s += need(i); return s; };
export const lvlOf = (xp: number) => { let l = 1; while (l < MAX_LVL && xp >= T(l + 1)) l++; return l; };
// подход +2, завершённое упражнение +10, бонус за тренировку: все подходы 50, от 80% — 35, меньше — 20
export const workoutXp = (sets: number, ex: number, of: number) => sets * 2 + ex * 10 + (of > 0 && sets === of ? 50 : of > 0 && sets / of >= 0.8 ? 35 : 20);
// питание: +4 за запись (до 5 в день), +15 если записей 3+ и калории в пределах ±15% от цели
export const dayXp = (entries: number, kcal: number, target: number | null) =>
  Math.min(5, entries) * 4 + (target && entries >= 3 && kcal >= target * 0.85 && kcal <= target * 1.15 ? 15 : 0);
export function nutriXp(diary: Record<string, { k: number; g: number }[]>, today: string, target: (ds: string) => number | null) {
  let x = 0;
  for (const ds in diary) {
    const es = diary[ds];
    if (ds > today || !es.length) continue; // будущие дни опыта не дают
    x += dayXp(es.length, es.reduce((a, e) => a + (e.k * e.g) / 100, 0), target(ds));
  }
  return x;
}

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
