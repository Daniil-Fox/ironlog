"use client";

import { Check, ChevronRight, Plus } from "lucide-react";
import { courseView, planOv, type Prog } from "@/entities/program";
import { GOALS, LEVELS, type Cfg, type Profile } from "@/entities/user";
import { levelGrad } from "@/entities/progress";
import { targets } from "@/entities/food";
import { MAX_LVL } from "@/shared/constants/levels";
import { dayLabel, dnum, monday, WD, ymdN } from "@/shared/lib/date";
import { ringOf } from "./Ring";
import type { DeskTab } from "./TodayHeader";
import type { WDetail } from "./WorkoutDetailSheet";

type Props = {
  prog: Prog; profile: Profile | null; cfg: Cfg; today: string; doneDays: Set<string>;
  hasSession: boolean; doneN: number; totalSets: number;
  lvl: number; lname: string; inLvl: number; span: number;
  eat: { k: number; p: number; f: number; c: number }; tNow: ReturnType<typeof targets> | null;
  setTab: (t: "me" | "prog" | "food") => void; setDtab: (t: DeskTab) => void; setXpOpen: (v: boolean) => void; setWDetail: (w: WDetail) => void;
  setFoodAdd: (v: boolean) => void; setOnb: (v: boolean) => void; goToDate: (ds: string) => void; onStart: (dayIdx: number) => void;
};

// Рабочий стол: уровень, курс, ближайшие тренировки, неделя, питание сегодня
export function DeskView({ prog, profile, cfg, today, doneDays, hasSession, doneN, totalSets, lvl, lname, inLvl, span, eat, tNow, setTab, setDtab, setXpOpen, setWDetail, setFoodAdd, setOnb, goToDate, onStart }: Props) {
  const { crs, fullLog, upc, todayFull, todayPlan } = courseView(prog, today);
  const dl = (ds: string) => dayLabel(ds, today);
  const weekDays = Array.from({ length: 7 }, (_, i) => ymdN(dnum(monday(new Date())) + i));
  return (
    <>
          <button className="prep" onClick={() => setTab("me")}>Подготовка: <b>{profile ? LEVELS[profile.level] : "не указана"}</b><ChevronRight /></button>
          <button className="lvl" onClick={() => setXpOpen(true)}>
            <div className="lvl-h"><b>Уровень {lvl} · {lname}</b><small>{lvl >= MAX_LVL ? "максимум" : `${Math.round(inLvl)} / ${span} XP`}</small></div>
            <div className="meter"><i style={{ width: `${lvl >= MAX_LVL ? 100 : Math.min(100, (inLvl / span) * 100)}%`, background: levelGrad(lvl) }} /></div>
          </button>
          <div className="banner" onClick={() => setDtab("course")}>
            <small>Курс {crs.n + 1} · {profile ? GOALS[profile.goal] : "Для зала"}</small>
            <b>{prog.title}</b>
            <small>30 тренировок · цикл {prog.cycle.map(c => (c ? "Т" : "О")).join(" ")}</small>
            <small>Выполнено: {fullLog.length} из 30</small>
          </div>
          <button className="link" onClick={() => setTab("prog")}>Сменить программу</button>
          <h3 className="sec">Следующие тренировки</h3>
          {upc(3).map((u, i) => {
            const live = hasSession && i === 0 && u.date === today, pct = live ? Math.round((doneN / Math.max(1, totalSets)) * 100) : 0;
            return <button key={u.date} className="wrow" onClick={() => setWDetail({ k: u.k, date: u.date, idx: u.idx })}>{ringOf(pct)}<span className="wt"><small>{u.k} тренировка · {dl(u.date)}</small><b>{prog.days[u.idx]?.title}</b></span>{i === 0 && <i className="dot" />}</button>;
          })}
          {!upc(1).length && <p className="hint">В программе нет тренировочных дней. Настрой расписание в «Планах».</p>}
          {cfg.desk.cal && <section className="card">
            <div className="card-h"><b>Эта неделя</b><button className="link" onClick={() => setDtab("cal")}>Календарь</button></div>
            <div className="ws">
              {weekDays.map((ds, i) => {
                const pl = planOv(prog, ds);
                return (
                  <button key={ds} className={`wd ${pl.train ? "t" : "r"}${ds === today ? " today" : ""}${doneDays.has(ds) ? " ok" : ""}${pl.ov ? " ov" : ""}`}
                    onClick={() => { goToDate(ds); setDtab("cal"); }}>
                    <small>{WD[i]}</small><b>{Number(ds.slice(8))}</b><em>{pl.train ? (prog.days[pl.idx]?.title ?? "·") : "отдых"}</em>
                  </button>
                );
              })}
            </div>
          </section>}
          {cfg.desk.food && <section className="card">
            <div className="card-h">
              <button className="fc-l" onClick={() => setTab("food")}><small>Питание сегодня</small><div className="fc-k"><b>{Math.round(eat.k)}</b><span>{tNow ? ` из ${tNow.kcal} ккал` : " ккал"}</span></div></button>
              <button className="btn sm" onClick={() => { setFoodAdd(true); setTab("food"); }}><Plus /> Добавить</button>
            </div>
            <div className="meter"><i style={{ width: tNow ? `${Math.min(100, (eat.k / tNow.kcal) * 100)}%` : "0%" }} /></div>
            {tNow ? <small className="fc-m">Б {Math.round(eat.p)}/{tNow.prot} · Ж {Math.round(eat.f)}/{tNow.fat} · У {Math.round(eat.c)}/{tNow.carb} г</small>
              : <button className="link" onClick={() => setOnb(true)}>Заполнить параметры, чтобы видеть цель</button>}
          </section>}
          {fullLog.length > 0 && <>
            <h3 className="sec">Выполнено</h3>
            {fullLog.slice(-3).reverse().map(l => { const k = fullLog.indexOf(l) + 1; return <button key={l.date + k} className="wrow done" onClick={() => setWDetail({ k, date: l.date, idx: l.idx, log: l })}><span className="ring ok"><em><Check /></em></span><span className="wt"><small>{k} тренировка · {dl(l.date)}</small><b>{l.title}</b></span><small>+{l.xp} XP</small></button>; })}
          </>}
      {!hasSession && todayPlan.train && !todayFull && <div className="cta"><button className="btn wide" onClick={() => onStart(todayPlan.idx)}>Начать тренировку</button></div>}
    </>
  );
}
