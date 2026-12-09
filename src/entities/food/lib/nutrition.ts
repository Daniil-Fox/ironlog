import { type Cfg, type Profile } from "@/entities/user";

export type Dish = { id: string; name: string; kind: "bf" | "main" | "snack"; b: 1 | 2 | 3; kcal: number; p: number; f: number; c: number };

// Значения на 100 г готового блюда — приблизительные, по типичным таблицам. b: 1 — эконом, 2 — средний, 3 — дороже.
export const DISHES: Dish[] = [
  { id: "oat", name: "Овсяная каша на молоке с бананом", kind: "bf", b: 1, kcal: 105, p: 3.8, f: 2.6, c: 17 },
  { id: "omelet", name: "Омлет из яиц с молоком и хлеб", kind: "bf", b: 1, kcal: 170, p: 10, f: 10, c: 10 },
  { id: "tvorog", name: "Творог 5% с яблоком и мёдом", kind: "bf", b: 1, kcal: 115, p: 11, f: 3.5, c: 10 },
  { id: "syrniki", name: "Сырники со сметаной", kind: "bf", b: 2, kcal: 220, p: 14, f: 10, c: 17 },
  { id: "yog", name: "Греческий йогурт с гранолой и ягодами", kind: "bf", b: 3, kcal: 130, p: 7, f: 5, c: 14 },
  { id: "pancake", name: "Протеиновые панкейки с ягодами", kind: "bf", b: 3, kcal: 190, p: 12, f: 6, c: 22 },
  { id: "buck", name: "Гречка с куриной грудкой и овощами", kind: "main", b: 1, kcal: 125, p: 12, f: 2.5, c: 13 },
  { id: "ricechk", name: "Рис с куриным бедром (без кожи) и овощами", kind: "main", b: 1, kcal: 135, p: 10, f: 4.5, c: 14 },
  { id: "pasta", name: "Макароны с фаршем из индейки", kind: "main", b: 1, kcal: 165, p: 9, f: 6, c: 18 },
  { id: "lentil", name: "Чечевица с овощами и яйцом", kind: "main", b: 1, kcal: 120, p: 8, f: 3, c: 15 },
  { id: "potchk", name: "Запечённый картофель с курицей", kind: "main", b: 1, kcal: 110, p: 10, f: 2, c: 13 },
  { id: "pollock", name: "Минтай с рисом и овощами", kind: "main", b: 1, kcal: 110, p: 11, f: 1.8, c: 12 },
  { id: "beef", name: "Говядина тушёная с булгуром", kind: "main", b: 2, kcal: 150, p: 13, f: 5, c: 14 },
  { id: "meatb", name: "Тефтели из индейки с гречкой", kind: "main", b: 2, kcal: 140, p: 12, f: 5, c: 11 },
  { id: "salmon", name: "Лосось запечённый с рисом и брокколи", kind: "main", b: 3, kcal: 165, p: 12, f: 7, c: 13 },
  { id: "quinoa", name: "Индейка с киноа и овощами", kind: "main", b: 3, kcal: 130, p: 12, f: 3, c: 12 },
  { id: "tuna", name: "Боул с тунцом, рисом и авокадо", kind: "main", b: 3, kcal: 160, p: 10, f: 7, c: 14 },
  { id: "kefir", name: "Кефир с бананом", kind: "snack", b: 1, kcal: 70, p: 3, f: 1.5, c: 11 },
  { id: "eggapple", name: "Варёные яйца и яблоко", kind: "snack", b: 1, kcal: 105, p: 7, f: 5, c: 8 },
  { id: "tv2", name: "Творог с ягодами", kind: "snack", b: 1, kcal: 100, p: 12, f: 2.5, c: 7 },
  { id: "nuts", name: "Орехи и сухофрукты", kind: "snack", b: 2, kcal: 450, p: 12, f: 28, c: 35 },
  { id: "yognut", name: "Греческий йогурт с орехами", kind: "snack", b: 3, kcal: 100, p: 8, f: 5, c: 6 },
  { id: "shake", name: "Протеиновый коктейль на молоке", kind: "snack", b: 3, kcal: 85, p: 9, f: 2, c: 8 },
];

export const SLOTS: Record<number, [string, Dish["kind"], number][]> = {
  3: [["Завтрак", "bf", 0.3], ["Обед", "main", 0.4], ["Ужин", "main", 0.3]],
  4: [["Завтрак", "bf", 0.25], ["Обед", "main", 0.35], ["Перекус", "snack", 0.12], ["Ужин", "main", 0.28]],
  5: [["Завтрак", "bf", 0.22], ["Перекус", "snack", 0.1], ["Обед", "main", 0.3], ["Полдник", "snack", 0.1], ["Ужин", "main", 0.28]],
};

// Расчёт: Миффлин — Сан-Жеор × активность (от числа тренировок в неделю) × поправка на цель
export function targets(p: Profile, c: Cfg, perWeek: number, train: boolean) {
  const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === "m" ? 5 : -161);
  const act = Math.min(1.7, 1.2 + 0.06 * perWeek), tdee = bmr * act;
  const goalK = { strength: 1.05, mass: 1.1, endurance: 1, fatloss: p.age < 18 ? 1 : 0.85 }[p.goal];
  const base = Math.max(p.sex === "m" ? 1500 : 1200, tdee * goalK + c.adj);
  const kcal = Math.round((base * (train ? 1.04 : 0.96)) / 10) * 10;
  const prot = Math.round(p.weight * { strength: 1.8, mass: 1.8, endurance: 1.5, fatloss: 2 }[p.goal]);
  const fat = Math.round(Math.max(p.weight * 0.8, (kcal * 0.25) / 9));
  const carb = Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4));
  return { bmr: Math.round(bmr), act, kcal, prot, fat, carb, water: Math.round((p.weight * 33 + (train ? 500 : 0)) / 50) * 50 };
}

export function portion(d: Dish, kcal: number) {
  const g = Math.min(d.kind === "snack" ? 400 : 650, Math.max(40, Math.round((kcal / d.kcal) * 10) * 10)), k = g / 100;
  return { g, kcal: Math.round(d.kcal * k), p: Math.round(d.p * k), f: Math.round(d.f * k), c: Math.round(d.c * k) };
}
