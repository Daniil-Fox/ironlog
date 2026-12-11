"use client";

import type { ReactNode } from "react";
import { ChevronLeft, ListChecks, Info, Star, Check, Plus, X } from "lucide-react";
import { Pic, Stepper } from "@/shared/ui";
import { ssClass } from "@/entities/program";
import { media } from "@/entities/exercise";
import { fmt, fmtLong } from "@/shared/lib/date";
import type { WorkoutSession } from "@/features/track-sets";

type Props = {
  wk: WorkoutSession; favs: string[]; toggleFav: (name: string) => void; showInfo: (name: string, muscle?: string, equipment?: string) => void;
  prevMap: Record<string, { kg: string; reps: string }[]>; step: number; onReplace: (exId: string) => void;
};

// Экран идущей тренировки: текущее упражнение, подходы, вес/повторения, отдых
export function WorkoutScreen({ wk, favs, toggleFav, showInfo, prevMap, step, onReplace }: Props) {
  const { session, ex, si, sg, partner, setOpen, rest, setRest, kg, setKg, reps, setReps, setListOpen, setFinishOpen, patchEx, addSet, rmSet, record, canRm, allSets, doneN, elapsed, left, select } = wk;
  const cfg = { step };
  if (!session || !ex) return null;
  return (
      <div className="wk">
        <header className="wk-head">
          <button className="icon" onClick={() => setOpen(false)} aria-label="Свернуть"><ChevronLeft /></button>
          <div className="wk-t"><b>{session.title}</b><small>{fmtLong(elapsed)} · упражнение {session.cur + 1} из {session.ex.length}</small></div>
          <button className="icon" onClick={() => setListOpen(true)} aria-label="Список упражнений"><ListChecks /></button>
          <button className="btn sm" onClick={() => setFinishOpen(true)}>Завершить</button>
        </header>
        <div className="bar"><i style={{ width: `${allSets.length ? (doneN / allSets.length) * 100 : 0}%` }} /></div>
        <div className="strip">{(() => {
          const chip = (i: number) => { const e = session.ex[i], fin = e.sets.every(s => s.done); return <button key={e.id} className={`chip-ex${i === session.cur ? " cur" : ""}${fin ? " done" : ""}`} onClick={() => select(i)} aria-label={e.name}><Pic m={media(e)} />{fin && <Check />}</button>; };
          const out: ReactNode[] = [];
          for (let i = 0; i < session.ex.length; i++) { if (ssClass(session.ex, i).includes("ss-a")) { out.push(<div className="ss-grp" key={`g${i}`}>{chip(i)}{chip(i + 1)}</div>); i++; } else out.push(chip(i)); }
          return out;
        })()}</div>
        <div className="stage" key={ex.id}>
          <div className="hero"><Pic m={media(ex)} anim /><button className="hero-i" onClick={() => showInfo(ex.name, ex.muscle, ex.equipment)} aria-label="Техника"><Info /></button><button className={`hero-s${favs.includes(ex.name) ? " on" : ""}`} onClick={() => toggleFav(ex.name)} aria-label="Избранное"><Star fill={favs.includes(ex.name) ? "currentColor" : "none"} /></button></div>
          <div className="ex-title"><h2>{ex.name}</h2><small>{ex.muscle} · {ex.equipment}</small>{partner && <div className="ss-badge"><b>Суперсет</b><small>связано с: {partner.name}</small></div>}</div>
          <div className="pills">
            {ex.sets.map((s, i) => <button key={s.id} className={`pill${s.done ? " done" : ""}${i === si ? " cur" : ""}`} onClick={() => s.done && patchEx(ex.id, e => ({ ...e, sets: e.sets.map(x => (x.id === s.id ? { ...x, done: false } : x)) }))}>{s.done ? <Check /> : i + 1}</button>)}
            <button className="pill add" aria-label="Добавить подход" onClick={addSet}><Plus /></button>
          </div>
          <p className="prevline">{sg?.note}{prevMap[ex.name] ? ` · прошлый раз: ${prevMap[ex.name].map(p => `${p.kg}×${p.reps}`).join(" · ")}` : ""}</p>
          <div className="steppers"><Stepper label="Вес, кг" value={kg} step={cfg.step} max={500} onChange={setKg} /><Stepper label="Повторения" value={reps} step={1} max={100} onChange={setReps} /></div>
          <div className="tools">
            <button onClick={() => onReplace(ex.id)}>Заменить упражнение</button>
            {canRm && <button onClick={rmSet}>Убрать подход</button>}
          </div>
        </div>
        <footer className="wk-foot">
          {rest && <div className="rest" style={{ ["--p" as string]: `${(left / rest.len) * 100}%` }}>
            <span className="rl">Отдых</span><button onClick={() => setRest({ ...rest, end: rest.end - 15000 })}>−15</button><b>{fmt(left)}</b><button onClick={() => setRest({ ...rest, end: rest.end + 15000, len: rest.len + 15 })}>+15</button>
            <button className="icon" onClick={() => setRest(null)} aria-label="Пропустить отдых"><X /></button>
          </div>}
          <button className="btn wide big" onClick={record} disabled={si < 0 || reps < 1}>{si >= 0 ? `Записать подход ${si + 1}/${ex.sets.length}` : "Упражнение выполнено"}</button>
        </footer>
      </div>
  );
}
