"use client";

import { Check, Dumbbell } from "lucide-react";
import { Sheet } from "./Sheet";
import { InfoBtn } from "./InfoBtn";
import { LOCAL_MEDIA } from "./media";
import { GOALS, LEVELS, suggest, type Cfg, type Goal, type Level, type Profile } from "./personal";
import { mergeCfg } from "./game";
import { rx, type Preset } from "./programs";

const N: Record<Level, number> = { beginner: 1, amateur: 2, advanced: 3 };
export const stars = (l: Level) => "★".repeat(N[l]) + "☆".repeat(3 - N[l]);
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const Th = ({ name }: { name: string }) => { const m = LOCAL_MEDIA[name]; return m?.length ? <div className="pic"><img src={m[0]} alt="" loading="lazy" /></div> : <div className="pic ph"><Dumbbell /></div>; };

export function PresetCard({ p, fit, onOpen }: { p: Preset; fit?: boolean; onOpen: () => void }) {
  return (
    <button className={`pcard g-${p.goal}`} onClick={onOpen}>
      <div className="pc-h"><b>{p.title}</b>{p.forMe ? <i className="stag ok">Для вас</i> : fit ? <i className="stag ok">Подходит вам</i> : null}</div>
      <small className="pc-t">{p.tagline}</small>
      <div className="pc-m"><span className="stars" aria-label={`Сложность: ${LEVELS[p.level]}`}>{stars(p.level)}</span><span>{LEVELS[p.level]}</span><span>{GOALS[p.goal]}</span></div>
      <div className="pc-m"><span>{p.perWeek} дн. в неделю</span><span>≈ {p.minutes} мин</span><span>{p.days.length} трен. в цикле</span></div>
    </button>
  );
}

// «Мои программы» в том же стиле, что карточки «Для меня» и «Библиотека»
export function MineCard({ title, level, goal, perWeek, trainings, exercises, minutes, active, onOpen, onPick }: { title: string; level?: Level; goal?: Goal; perWeek: number; trainings: number; exercises: number; minutes: number; active: boolean; onOpen: () => void; onPick: () => void }) {
  return (
    <div role="button" tabIndex={0} className={`pcard mine g-${goal ?? "mass"}${active ? " act" : ""}`} onClick={onOpen} onKeyDown={e => { if (e.key === "Enter") onOpen(); }}>
      <button className={`pc-sel${active ? " on" : ""}`} aria-label={active ? "Активная программа" : "Выбрать программу"} title={active ? "Активная программа" : "Выбрать программу"} aria-pressed={active} onClick={e => { e.stopPropagation(); if (!active) onPick(); }}><Check /></button>
      <div className="pc-h"><b>{title}</b></div>
      <small className="pc-t">Упражнений: {exercises}</small>
      <div className="pc-m">{level ? <><span className="stars" aria-label={`Сложность: ${LEVELS[level]}`}>{stars(level)}</span><span>{LEVELS[level]}</span></> : <span>Своя программа</span>}{goal && <span>{GOALS[goal]}</span>}</div>
      <div className="pc-m"><span>{perWeek} дн. в неделю</span><span>≈ {minutes} мин</span><span>{trainings} трен. в цикле</span></div>
    </div>
  );
}

export function PresetDetail({ p, profile, cfg, ownedId, onAdd, onInfo, onClose }: { p: Preset; profile: Profile | null; cfg: Cfg; ownedId?: string; onAdd: () => void; onInfo: (name: string, muscle: string, equipment: string) => void; onClose: () => void }) {
  const r = rx(p.goal, cfg), ecfg = mergeCfg(cfg, p.goal, 0), pg = profile ? { ...profile, goal: p.goal } : null;
  return (
    <Sheet tall title={p.title} onClose={onClose}>
      <div className="pc-m big"><span className="stars">{stars(p.level)}</span><span>{LEVELS[p.level]}</span><span>{GOALS[p.goal]}</span></div>
      <div className="pc-m"><span>{p.perWeek} дн. в неделю</span><span>≈ {p.minutes} мин</span><span>цикл: {p.cycle.map(c => (c ? "Т" : "О")).join(" ")}</span></div>
      <h3 className="sec">На что нацелена</h3>
      <p className="desc">{p.about}</p>
      <h3 className="sec">Кому подходит</h3>
      <ul className="tips">{p.who.map(w => <li key={w}>{w}</li>)}</ul>
      <h3 className="sec">Параметры для вас</h3>
      <p className="desc">{r.sets} подхода · базовые движения {r.reps[0]}–{r.reps[1]} повторений, изолирующие {r.iso[0]}–{r.iso[1]} · отдых {mmss(r.rest)}. {profile && profile.goal !== p.goal ? `Программа нацелена на «${GOALS[p.goal]}», поэтому подходы и повторения взяты под эту цель, а не под «${GOALS[profile.goal]}». ` : ""}Вес растёт по двойной прогрессии: когда во всех подходах достигнут верх диапазона, добавляется шаг веса. Диапазоны можно изменить в профиле.</p>
      <h3 className="sec">Тренировки</h3>
      {p.days.map(dy => (
        <div className="card" key={dy.title}>
          <b>{dy.title}</b>
          <ul className="list">
            {dy.ex.map(e => {
              const sg = pg ? suggest(e, 0, undefined, pg, ecfg) : null;
              return <li className="prow" key={e.name}><Th name={e.name} /><div><b>{e.name}</b><small>{e.muscle} · {e.equipment}{sg ? ` · старт ${sg.kg ? `≈ ${sg.kg} кг × ${sg.reps}` : `${sg.reps} повторений`}` : ""}</small></div><InfoBtn onClick={() => onInfo(e.name, e.muscle, e.equipment)} /></li>;
            })}
          </ul>
        </div>
      ))}
      <button className="btn wide" onClick={onAdd}>{ownedId ? "Выбрать программу" : "Добавить в мои и выбрать"}</button>
    </Sheet>
  );
}
