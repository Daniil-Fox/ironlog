"use client";

import { Check } from "lucide-react";
import { Sheet, Pic, InfoBtn } from "@/shared/ui";
import { ssClass } from "@/entities/program";
import { media } from "@/entities/exercise";
import { volume } from "@/entities/workout";
import { fmtLong } from "@/shared/lib/date";
import type { WorkoutSession } from "@/features/track-sets";

// Список упражнений тренировки: быстрый переход к любому
export function ExerciseListSheet({ wk, showInfo }: { wk: WorkoutSession; showInfo: (name: string, muscle?: string, equipment?: string) => void }) {
  const { session, setListOpen, select } = wk;
  if (!wk.listOpen || !session) return null;
  return (
    <Sheet title="Упражнения тренировки" onClose={() => setListOpen(false)}>
        <ul className="list">{session.ex.map((e, i) => { const n = e.sets.filter(s => s.done).length; return <li className={`prow tap ${ssClass(session.ex, i)}`} key={e.id} onClick={() => { select(i); setListOpen(false); }}><Pic m={media(e)} /><div><b>{e.name}</b><small>{n}/{e.sets.length} подходов</small></div><InfoBtn onClick={() => showInfo(e.name, e.muscle, e.equipment)} />{n === e.sets.length ? <Check className="okc" /> : i === session.cur ? <span className="tag">Сейчас</span> : null}</li>; })}</ul>
      </Sheet>
  );
}

// Подтверждение завершения: итоги, обновление плана дня, сохранение или отмена
export function FinishSheet({ wk, onSave }: { wk: WorkoutSession; onSave: () => void }) {
  const { session, doneN, allSets, elapsed, updatePlan, setUpdatePlan, setFinishOpen, reset } = wk;
  if (!wk.finishOpen || !session) return null;
  return (
    <Sheet title="Завершить тренировку?" onClose={() => setFinishOpen(false)}>
        <div className="stats"><div><b>{doneN}</b><small>подходов</small></div><div><b>{volume(allSets).toLocaleString("ru-RU")}</b><small>кг объём</small></div><div><b>{fmtLong(elapsed)}</b><small>время</small></div></div>
        {doneN < allSets.length && <p className="hint left">Невыполненные подходы не попадут в историю.</p>}
        <label className="opt"><input type="checkbox" checked={updatePlan} onChange={e => setUpdatePlan(e.target.checked)} /> Обновить состав дня в программе</label>
        <button className="btn wide" onClick={onSave}>Сохранить и завершить</button>
        <button className="btn ghost wide danger" onClick={reset}>Отменить без сохранения</button>
      </Sheet>
  );
}
