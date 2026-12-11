import { dnum, ymdN } from "@/shared/lib/date";
import { planOv } from "./schedule";
import type { Course } from "../model/types";
import type { Prog } from "../model/types";

export type Upcoming = { date: string; idx: number; k: number };

// Ближайшие тренировочные дни по расписанию. doneCount — сколько тренировок курса уже выполнено (для сквозного номера k).
// Если сегодняшняя тренировка выполнена, отсчёт начинается с завтра.
export const upcoming = (prog: Prog, today: string, todayFull: boolean, doneCount: number, cnt: number): Upcoming[] => {
  const out: Upcoming[] = [], n0 = dnum(today) + (todayFull ? 1 : 0);
  for (let i = 0; out.length < cnt && i < 400; i++) {
    const ds = ymdN(n0 + i), pl = planOv(prog, ds);
    if (pl.train) out.push({ date: ds, idx: pl.idx, k: doneCount + out.length + 1 });
  }
  return out;
};

// Состояние курса активной программы: журнал, выполненные тренировки, сегодняшний план и ближайшие тренировки
export function courseView(prog: Prog, today: string) {
  const crs: Course = prog.course ?? { n: 0, log: [], prev: [] };
  const fullLog = crs.log.filter(l => l.full), todayFull = fullLog.some(l => l.date === today), todayPlan = planOv(prog, today);
  return { crs, fullLog, todayFull, todayPlan, upc: (cnt: number) => upcoming(prog, today, todayFull, fullLog.length, cnt) };
}
