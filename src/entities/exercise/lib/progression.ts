import type { Cfg, Profile } from "@/entities/user";

type E = { name: string; muscle: string; equipment: string };
type Prev = { kg: string; reps: string };

export const rng = (p: Profile | null, c: Cfg) => c.reps[p?.goal ?? "mass"];
const COMPOUND = /присед|жим (штанги|ногами|гантелей лёжа|гантелей на накл|гантелей нейтр|гантелей на полу|в тренажёр|в смите|гантелей сидя|арнольда|плечами)|тяга (штанги|верхнего|нижнего|горизонтального|т-грифа|гантели|гантелей)|подтягив|отжиман|румынск|становая|выпады|болгарск|гоблет|мост|шаги на платформу/;
export const isCompound = (name: string) => COMPOUND.test(name.toLowerCase());
// Базовые движения идут в диапазоне цели, изолирующие: на 4 (сила) или 2 (масса) повторения выше
export function erng(e: { name: string }, p: Profile | null, c: Cfg): [number, number] {
  const [lo, hi] = rng(p, c);
  if (isCompound(e.name)) return [lo, hi];
  const d = { strength: 4, mass: 2, endurance: 0, fatloss: 0 }[p?.goal ?? "mass"];
  return [lo + d, hi + d];
}

// Ориентир: отношение одноповторного максимума к массе тела у мужчины-любителя, который тренируется только в зале.
// Для гантелей — на одну руку.
function ratio(e: E): number {
  const s = `${e.name} ${e.equipment} ${e.muscle}`.toLowerCase(), has = (r: RegExp) => r.test(s);
  if (has(/отжиман|подтягив|планк|скручив|пресс|брусьях/)) return 0;
  if (has(/румынск|становая/)) return 1.2;
  if (has(/гоблет/)) return 0.3;
  if (has(/присед/)) return has(/штанг/) ? 1.1 : 0.8;
  if (has(/жим ногами/)) return 2;
  if (has(/жим/) && has(/лёжа|наклон/)) return has(/гантел/) ? 0.35 : 0.9;
  if (has(/жим/) && has(/тренажёр/)) return 0.8;
  if (has(/жим/)) return has(/гантел/) ? 0.25 : 0.55;
  if (has(/тяга|блок/) && !has(/трицепс/)) return 0.8;
  if (has(/сгибани.*ног|разгибани.*ног/)) return 0.5;
  if (has(/сгибани.*рук|бицепс|молот/)) return has(/гантел/) ? 0.2 : 0.45;
  if (has(/трицепс|разгибани.*рук/)) return 0.5;
  if (has(/разведен|в стороны|махи/)) return 0.1;
  if (has(/икр/)) return 1;
  return has(/гантел/) ? 0.2 : has(/штанг/) ? 0.6 : 0.5;
}

export function startKg(e: E, p: Profile, c: Cfg): number {
  const r = ratio(e); if (!r) return 0;
  const [lo, hi] = erng(e, p, c), reps = Math.round((lo + hi) / 2);
  const lv = { beginner: 0.7, amateur: 1, advanced: 1.4 }[p.level];
  const ag = p.age < 18 ? 0.8 : p.age >= 50 ? 0.85 : p.age >= 40 ? 0.93 : 1;
  const orm = r * p.weight * lv * (p.sex === "f" ? 0.7 : 1) * ag;
  const w = (orm / (1 + (reps + 2) / 30)) * (c.safety / 100); // запас 2 повтора + коэффициент осторожности
  return Math.max(c.step, Math.round(w / c.step) * c.step);
}

// Подсказка для подхода: по истории (двойная прогрессия) или по параметрам профиля
export function suggest(e: E, i: number, prev: Prev[] | undefined, p: Profile | null, c: Cfg): { kg: number; reps: number; note: string } {
  const [lo, hi] = erng(e, p, c), mid = Math.round((lo + hi) / 2), goal = `цель ${lo}–${hi} повторений`;
  if (prev?.length) {
    const pv = prev[Math.min(i, prev.length - 1)];
    if (prev.every(x => Number(x.reps) >= hi)) {
      const kg = Math.round((Math.max(...prev.map(x => Number(x.kg) || 0)) + c.step) * 100) / 100;
      return { kg, reps: lo, note: `Все подходы дошли до ${hi}: прибавка ${c.step} кг` };
    }
    return { kg: Number(pv.kg) || 0, reps: Math.min(hi, Math.max(lo, Number(pv.reps) || lo)), note: `Держи вес и добирай повторы, ${goal}` };
  }
  if (!p) return { kg: 0, reps: mid, note: `${goal[0].toUpperCase()}${goal.slice(1)}. Заполни профиль, и я подскажу стартовый вес` };
  const kg = startKg(e, p, c);
  return { kg, reps: mid, note: kg ? `Старт по профилю: ${kg} кг, ${goal}` : `Свой вес, ${goal}` };
}
