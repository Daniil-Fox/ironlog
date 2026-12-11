"use client";

import { Sheet, Pic, InfoBtn } from "@/shared/ui";
import { ssClass, type LogItem, type Prog } from "@/entities/program";
import { media } from "@/entities/exercise";
import { dayLabel } from "@/shared/lib/date";

export type WDetail = { k: number; date: string; idx: number; log?: LogItem };

// Тренировка курса: выполненная (из журнала) или запланированная (из программы)
export function WorkoutDetailSheet({ wDetail, prog, today, hasSession, todayFull, todayTrain, mOf, showInfo, onStart, onClose }: {
  wDetail: WDetail; prog: Prog; today: string; hasSession: boolean; todayFull: boolean; todayTrain: boolean;
  mOf: (name: string) => string[] | undefined; showInfo: (name: string, muscle?: string, equipment?: string) => void; onStart: (dayIdx: number) => void; onClose: () => void;
}) {
  const dl = (ds: string) => dayLabel(ds, today);
  const d = prog.days[wDetail.idx], lg = wDetail.log, can = !lg && wDetail.date === today && !hasSession && !todayFull && todayTrain;
  return (
          <Sheet tall title={`${wDetail.k} тренировка`} onClose={onClose}>
            <h2>{lg ? lg.title : d?.title}</h2>
            <small className="cap">{dl(wDetail.date)}{lg ? ` · ${lg.sets} из ${lg.of} подходов · +${lg.xp} XP` : ""}</small>
            <ul className="list" style={{ marginTop: 8 }}>
              {lg ? lg.ex.map(([n, t2]) => <li className="prow" key={n}><Pic m={mOf(n)} /><div><b>{n}</b><small>{t2}</small></div><InfoBtn onClick={() => showInfo(n)} /></li>)
                : d?.ex.map((x, i) => <li className={`prow ${ssClass(d.ex, i)}`} key={x.name + i}><Pic m={media(x)} /><div><b>{x.name}</b><small>{x.muscle} · {x.equipment}</small></div><InfoBtn onClick={() => showInfo(x.name, x.muscle, x.equipment)} /></li>)}
            </ul>
            {can ? <button className="btn wide" onClick={() => { onStart(wDetail.idx); onClose(); }}>Начать тренировку</button>
              : !lg && <p className="hint left">Начать можно в запланированный день: {dl(wDetail.date)}.</p>}
          </Sheet>
  );
}
