"use client";

import { Sheet } from "@/shared/ui";
import { GOALS, type Cfg, type Goal } from "@/entities/user";
import { levelName } from "@/entities/progress";
import { mergeCfg } from "@/entities/program";

export type CourseDone = { lvl: number; b: number; goal: Goal };

// После 30-й тренировки: новый уровень и параметры следующего блока
export function CourseDoneSheet({ courseDone, cfg, programTitle, onClose }: { courseDone: CourseDone; cfg: Cfg; programTitle: string; onClose: () => void }) {
  const b = mergeCfg(cfg, courseDone.goal, courseDone.b);
  return (
    <Sheet title="Курс пройден!" onClose={onClose}>
          <div className="big-kcal">Уровень {courseDone.lvl}</div><p><b>{levelName(cfg, courseDone.lvl)}</b></p>
          <p>Программа «{programTitle}» перестроена: блок {courseDone.b + 1} под цель «{GOALS[courseDone.goal]}».</p>
          <ul className="tips"><li>Подходов в упражнении: {b.sets}</li><li>Повторений: {b.reps[courseDone.goal][0]}–{b.reps[courseDone.goal][1]}</li><li>Отдых между подходами: {b.rest} с</li><li>Вес растёт по принципу двойной прогрессии.</li></ul>
          <button className="btn wide" onClick={() => onClose()}>Продолжить</button>
    </Sheet>
  );
}
