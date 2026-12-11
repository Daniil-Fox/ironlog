import { uid } from "@/shared/lib/id";
import { ahead, cyc } from "./schedule";
import { fixSg, partnerIdx } from "./superset";
import type { Prog, Tpl } from "../model/types";
import { dnum } from "@/shared/lib/date";

// Правки программы — чистые функции: берут программу и возвращают новую.

// правка упражнений дня; после каждой правки суперсеты снова проверяются (только пары соседей)
export const editDay = (p: Prog, di: number, fn: (xs: Tpl[]) => Tpl[]): Prog => ({ ...p, days: p.days.map((d, k) => (k === di ? { ...d, ex: fixSg(fn(d.ex)) } : d)) });

// число подходов упражнения (1–8); у суперсета меняется у обоих упражнений пары
export const changeSets = (xs: Tpl[], i: number, dlt: number, defSets: number): Tpl[] => {
  const j = partnerIdx(xs, i), n = Math.min(8, Math.max(1, (xs[i].ns ?? defSets) + dlt));
  return xs.map((e, k) => (k === i || k === j ? { ...e, ns: n } : e));
};

// связать/разорвать суперсет между упражнениями i и i+1; нельзя связать, если одно из них уже в другой паре
export const toggleSuperset = (xs: Tpl[], i: number, defSets: number, newId: () => string = uid): Tpl[] => {
  const a = xs[i], b = xs[i + 1];
  if (!a || !b) return xs;
  if (a.sg && a.sg === b.sg) return xs.map((e, k) => (k === i || k === i + 1 ? { ...e, sg: undefined } : e));
  if (a.sg || b.sg) return xs;
  const g = newId(), n = Math.max(a.ns ?? defSets, b.ns ?? defSets);
  return xs.map((e, k) => (k === i || k === i + 1 ? { ...e, sg: g, ns: n } : e));
};

type DoneEx = { name: string; muscle: string; equipment: string; img?: string; img2?: string; sg?: string; ns?: number; sets: unknown[] };
// «Обновить состав дня в программе» по итогам тренировки (число подходов запоминается, только если оно отличается от обычного)
export const dayFromSession = (p: Prog, dayIdx: number, ex: DoneEx[], defSets: number): Prog => ({
  ...p,
  days: p.days.map((d, i) => (i === dayIdx ? { ...d, ex: ex.map(({ name, muscle, equipment, img, img2, sg, ns, sets }) => ({ name, muscle, equipment, img, img2, sg, ns: ns !== undefined || sets.length !== defSets ? sets.length : undefined })) } : d)),
});

// убрать ручную правку расписания на дату
export const clearOverride = (p: Prog, date: string): Prog => { const ov = { ...(p.ov ?? {}) }; delete ov[date]; return { ...p, ov }; };

// Выбор тренировки на дату. k < 0 — отдых, k >= 0 — номер дня программы.
// shift: меняет очередь (выбранная тренировка становится ближайшей на этой дате, дальше по порядку); без shift правится только этот день
export const setDayChoice = (p: Prog, date: string, k: number, shift: boolean): Prog => {
  const D = p.days.length || 1, ov = { ...(p.ov ?? {}) };
  let q = p.q ?? 0;
  if (k < 0) { ov[date] = -1; if (shift) q = (q + 1) % D; }
  else if (!shift) ov[date] = k;
  else { if (!cyc(p, dnum(date))) ov[date] = k; else delete ov[date]; q = (((k - ahead(p, date)) % D) + D) % D; }
  return { ...p, ov, q };
};
