import type { Ex, Session, SetRow } from "@/entities/workout";

// Что делать после записи подхода.
//  partner — суперсет: после подхода первого упражнения сразу идём ко второму, без отдыха;
//  next    — запускаем отдых; to — на какое упражнение перейти (null — остаёмся), finish — все подходы выполнены.
export type AfterRecord = { type: "partner"; to: number } | { type: "next"; to: number | null; finish: boolean };

export function afterRecord(session: Session, ex: Ex, sets: SetRow[], partner?: Ex): AfterRecord {
  const un = (e: Ex) => (e.id === ex.id ? sets : e.sets).some(x => !x.done), cur = session.cur, n = session.ex.length;
  if (partner && sets.filter(x => x.done).length > partner.sets.filter(x => x.done).length && partner.sets.some(x => !x.done)) return { type: "partner", to: session.ex.indexOf(partner) };
  let tgt = -1;
  if (partner) { const pair = session.ex.indexOf(ex) < session.ex.indexOf(partner) ? [ex, partner] : [partner, ex], f = pair.find(un); if (f) tgt = session.ex.indexOf(f); }
  if (tgt < 0 && !un(ex) && !(partner && un(partner))) {
    for (let k = 1; k <= n && tgt < 0; k++) { const c = (cur + k) % n; if (c !== cur && un(session.ex[c])) tgt = c; }
    if (tgt < 0) return { type: "next", to: null, finish: true };
  }
  return { type: "next", to: tgt >= 0 && tgt !== cur ? tgt : null, finish: false };
}

// В суперсете подходы добавляются и убираются у обоих упражнений сразу: их число всегда равно
export const canRemoveSet = (ex: Ex, partner?: Ex) =>
  ex.sets.length > 1 && !ex.sets[ex.sets.length - 1].done && (!partner || (partner.sets.length > 1 && !partner.sets[partner.sets.length - 1].done));
