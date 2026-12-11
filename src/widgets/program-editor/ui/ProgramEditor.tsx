"use client";

import { useEffect, useState } from "react";
import { Plus, Minus, Trash2, Link2, Link2Off } from "lucide-react";
import { Sheet, SwipeRow, Pic, InfoBtn } from "@/shared/ui";
import { changeSets, editDay, ssClass, toggleSuperset, type Prog, type Tpl } from "@/entities/program";
import { media } from "@/entities/exercise";
import { monday, WD } from "@/shared/lib/date";

type Props = {
  ep: Prog; activeProgId: string; canDelete: boolean; defSets: number;
  onChange: (fn: (p: Prog) => Prog) => void; onClose: () => void; onActivate: () => void; onDelete: () => void;
  onAddExercise: (dayIdx: number) => void; showInfo: (name: string, muscle?: string, equipment?: string) => void;
};

// Редактор программы: расписание цикла, тренировочные дни, упражнения, суперсеты
export function ProgramEditor({ ep, activeProgId, canDelete, defSets, onChange, onClose, onActivate, onDelete, onAddExercise, showInfo }: Props) {
  const [swipeId, setSwipeId] = useState("");
  useEffect(() => {
    if (!swipeId) return;
    const h = (e: PointerEvent) => { if (!(e.target as Element).closest?.(".swipe-del")) setSwipeId(""); };
    document.addEventListener("pointerdown", h);
    return () => document.removeEventListener("pointerdown", h);
  }, [swipeId]);
  const ecfg = { sets: defSets };
  const setProg = (_id: string, fn: (p: Prog) => Prog) => onChange(fn);
  const edDay = (pid: string, di: number, fn: (xs: Tpl[]) => Tpl[]) => setProg(pid, p => editDay(p, di, fn));
  const changeNs = (pid: string, di: number, i: number, dlt: number) => edDay(pid, di, xs => changeSets(xs, i, dlt, defSets));
  const toggleLink = (pid: string, di: number, i: number) => edDay(pid, di, xs => toggleSuperset(xs, i, defSets));
  return (
      <Sheet tall title="Программа" onClose={onClose}>
        <input className="field" value={ep.title} onChange={e => setProg(ep.id, p => ({ ...p, title: e.target.value }))} aria-label="Название программы" />
        <h3 className="sec">Расписание</h3>
        <p className="hint left">Нажми на день цикла, чтобы переключить: Т — тренировка, О — отдых.</p>
        <div className="cycle">
          {ep.cycle.map((c, i) => <button key={i} className={c ? "t" : ""} onClick={() => setProg(ep.id, p => ({ ...p, cycle: p.cycle.map((v, k) => (k === i ? !v : v)) }))}><small>{ep.cycle.length === 7 ? WD[(((new Date(ep.start + "T00:00").getDay() + 6) % 7) + i) % 7] : i + 1}</small>{c ? "Т" : "О"}</button>)}
          <button className="ctl" aria-label="Добавить день цикла" onClick={() => setProg(ep.id, p => (p.cycle.length < 14 ? { ...p, cycle: [...p.cycle, false] } : p))}><Plus /></button>
          <button className="ctl" aria-label="Убрать день цикла" disabled={ep.cycle.length <= 2} onClick={() => setProg(ep.id, p => ({ ...p, cycle: p.cycle.slice(0, -1) }))}><Minus /></button>
        </div>
        <label className="frow">Начало цикла<input type="date" value={ep.start} onChange={e => e.target.value && setProg(ep.id, p => ({ ...p, start: e.target.value, rot: [] }))} /></label>
        <button className="link" onClick={() => setProg(ep.id, p => ({ ...p, start: monday(new Date()), rot: [] }))}>Начать цикл с понедельника этой недели</button>
        <h3 className="sec">Тренировочные дни</h3>
        <p className="hint left">Потяни упражнение справа налево, чтобы удалить. Кнопка «Связать в суперсет» между двумя соседними упражнениями объединяет их: подходы идут по очереди, отдых после пары, число подходов у пары одинаковое.</p>
        {ep.days.map((d, di) => (
          <div className="card" key={di}>
            <div className="day-h"><input className="field slim" value={d.title} onChange={e => setProg(ep.id, p => ({ ...p, days: p.days.map((x, k) => (k === di ? { ...x, title: e.target.value } : x)) }))} aria-label="Название дня" />
              {ep.days.length > 1 && <button className="icon danger" aria-label="Удалить день" onClick={() => setProg(ep.id, p => ({ ...p, days: p.days.filter((_, k) => k !== di) }))}><Trash2 /></button>}</div>
            <ul className="list">
              {d.ex.flatMap((x, i) => {
                const id = `${ep.id}-${di}-${x.name}-${i}`, nx2 = d.ex[i + 1];
                const row = <li key={id} className={ssClass(d.ex, i)}><SwipeRow open={swipeId === id} onOpen={() => setSwipeId(id)} onClose={() => setSwipeId("")}
                  onDelete={() => { setSwipeId(""); edDay(ep.id, di, xs => xs.filter((_, j) => j !== i)); }}>
                  <div className="prow"><Pic m={media(x)} /><div><b>{x.name}</b><small>{x.muscle} · {x.equipment}</small></div>
                    <span className="setc" onPointerDown={e => e.stopPropagation()}><button aria-label="Меньше подходов" onClick={() => changeNs(ep.id, di, i, -1)}><Minus /></button><b>{x.ns ?? ecfg.sets}×</b><button aria-label="Больше подходов" onClick={() => changeNs(ep.id, di, i, 1)}><Plus /></button></span>
                    <InfoBtn onClick={() => showInfo(x.name, x.muscle, x.equipment)} /></div></SwipeRow></li>;
                if (!nx2) return [row];
                const linked = !!x.sg && x.sg === nx2.sg, free = !x.sg && !nx2.sg;
                return [row, <li key={`${id}-l`} className={`lnk${linked ? " on ss ss-a ss-b" : ""}`}><button disabled={!linked && !free} onClick={() => toggleLink(ep.id, di, i)}>{linked ? <Link2Off /> : <Link2 />}{linked ? "Суперсет · разорвать" : "Связать в суперсет"}</button></li>];
              })}
            </ul>
            {!d.ex.length && <p className="hint left">Пока пусто</p>}
            <button className="btn ghost wide" onClick={() => onAddExercise(di)}><Plus /> Упражнение</button>
          </div>
        ))}
        <button className="btn ghost wide" onClick={() => setProg(ep.id, p => ({ ...p, days: [...p.days, { title: `День ${p.days.length + 1}`, ex: [] }] }))}><Plus /> Добавить день</button>
        {ep.id !== activeProgId && <button className="btn wide" onClick={() => { onActivate(); onClose(); }}>Сделать активной</button>}
        {canDelete && <button className="btn ghost wide danger" onClick={onDelete}>Удалить программу</button>}
      </Sheet>
  );
}
