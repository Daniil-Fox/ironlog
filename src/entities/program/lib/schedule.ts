import { dnum, monday, todayS, ymd, ymdN } from "@/shared/lib/date";
import { uid } from "@/shared/lib/id";
import type { Preset } from "../model/catalog";
import type { Prog } from "../model/types";

// n — номер дня от эпохи; цикл тренировка/отдых по дням, тренировочные дни по очереди берут дни программы
export const isFull = (p: Prog, ds: string) => !!p.course?.log.some(l => l.date === ds && l.full);
export const cyc = (p: Prog, n: number) => { const L = p.cycle.length, m = (((n - dnum(p.start)) % L) + L) % L; return p.cycle[m]; };
// сколько тренировочных дней графика (без ручных правок) стоит в очереди перед датой ds
export const ahead = (p: Prog, ds: string) => {
  const t = todayS(), a = dnum(t) + (isFull(p, t) ? 1 : 0), b = dnum(ds);
  let c = 0;
  for (let n = a; n < b; n++) if (cyc(p, n) && p.ov?.[ymdN(n)] === undefined) c++;
  return c;
};
// Расписание на дату: график «тренировка / отдых» привязан к датам, а какая именно тренировка идёт, определяет очередь p.q.
// Пока тренировка не выполнена, она остаётся первой в очереди, сколько бы дней ни прошло. ov — ручные правки на конкретный день (номер дня или -1 для отдыха).
export const planOv = (p: Prog, ds: string, useOv = true) => {
  const D = p.days.length || 1, o = useOv ? p.ov?.[ds] : undefined;
  if (o !== undefined) return o < 0 ? { train: false, idx: 0, ov: true } : { train: true, idx: Math.min(o, D - 1), ov: true };
  if (!cyc(p, dnum(ds))) return { train: false, idx: 0, ov: false };
  const t = todayS();
  if (ds < t || (ds === t && isFull(p, t))) {
    const l = [...(p.course?.log ?? []), ...(p.course?.prev ?? []).flatMap(c => c.log)].find(x => x.date === ds);
    return { train: true, idx: l ? l.idx : -1, ov: false };
  }
  return { train: true, idx: ((((p.q ?? 0) + ahead(p, ds)) % D) + D) % D, ov: false };
};

export const TTRTTRR = [true, true, false, true, true, false, false];
export const fromPreset = (p: Preset): Prog => ({ id: uid(), title: p.title, cycle: [...p.cycle], start: p.cycle.length === 7 ? monday(new Date()) : ymd(new Date()), days: JSON.parse(JSON.stringify(p.days)), src: p.id, level: p.level, goal: p.goal });
