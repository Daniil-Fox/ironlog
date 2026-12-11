import type { Cfg, Goal } from "@/entities/user";
import { lvlOf, T } from "@/entities/progress";
import { MAX_LVL } from "@/shared/constants/levels";
import type { LogItem, Prog } from "../model/types";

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


export const COURSE_SIZE = 30;

// Итог выполненной тренировки для курса: журнал, опыт и (после 30-й полной тренировки) переход на следующий блок.
// baseXp — накопленный опыт (cfg.game.base), nx — опыт за питание (считается из дневника, в базу не входит).
export function completeWorkout(pr: Prog, dayIdx: number, item: LogItem, xp: number, baseXp: number, nx: number) {
  const c0 = pr.course ?? { n: 0, log: [], prev: [] };
  const log = [...c0.log, item], lvl0 = c0.lvl0 ?? lvlOf(baseXp + nx);
  const finished = log.filter(l => l.full).length >= COURSE_SIZE;
  let base = baseXp + xp;
  if (finished && lvl0 < MAX_LVL) base = Math.max(base, T(lvl0 + 1) - nx); // 30-я тренировка гарантированно поднимает уровень
  const level = lvlOf(base + nx);
  const apply = (p: Prog): Prog => ({
    ...p,
    q: item.full && dayIdx === (p.q ?? 0) ? ((p.q ?? 0) + 1) % (p.days.length || 1) : p.q ?? 0,
    course: finished ? { n: c0.n + 1, log: [], prev: [...c0.prev, { n: c0.n, log }], lvl0: level } : { ...c0, log, lvl0 },
  });
  return { base, finished, level, block: c0.n + 1, apply };
}
