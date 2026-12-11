"use client";

import { Sheet } from "@/shared/ui";
import { MAX_LVL } from "@/shared/constants/levels";
import type { Cfg } from "@/entities/user";
import { levelGrad, levelGradDark, namesOf } from "../lib/levels";
import { T } from "../lib/game";

// Силовой уровень: текущий и ближайшие
export function XpSheet({ lvl, lname, inLvl, span, cfg, totalXp, onClose }: { lvl: number; lname: string; inLvl: number; span: number; cfg: Cfg; totalXp: number; onClose: () => void }) {
  return (
      <Sheet title="Силовой уровень" onClose={onClose}>
        <div className="lv-hero" style={{ background: levelGradDark(lvl) }}>
          <small>Уровень {lvl} из {MAX_LVL}</small><b>{lname}</b>
          <span>{lvl >= MAX_LVL ? "Высший уровень достигнут" : `${Math.round(inLvl)} / ${span} XP до следующего`}</span>
          <div className="lv-bar"><i style={{ width: `${lvl >= MAX_LVL ? 100 : Math.min(100, (inLvl / span) * 100)}%`, background: levelGrad(lvl) }} /></div>
        </div>
        {lvl < MAX_LVL && <h3 className="sec">Впереди</h3>}
        <ul className="lv-list">
          {namesOf(cfg).map((n, i) => ({ n, k: i + 1 })).filter(x => x.k > lvl).map(({ n, k }) => {
            const left = Math.max(0, Math.round(T(k) - totalXp)), pct = Math.min(100, (totalXp / T(k)) * 100);
            return <li key={k} className="lv-row">
              <div><em>{k}</em><b>{n}</b><small>ещё {left.toLocaleString("ru-RU")} XP</small></div>
              <div className="lv-track"><i style={{ width: `${pct}%`, background: levelGrad(k) }} /></div>
            </li>;
          })}
        </ul>
        <p className="hint left">Уровень растёт, пока ты держишься диеты и закрываешь тренировочные дни и программы.</p>
      </Sheet>
  );
}
