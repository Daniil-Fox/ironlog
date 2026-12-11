"use client";

import { Check } from "lucide-react";
import { courseView, type Prog } from "@/entities/program";
import { GOALS, type Cfg, type Goal, type Profile } from "@/entities/user";
import { dayLabel } from "@/shared/lib/date";
import { ringOf } from "./Ring";
import type { WDetail } from "./WorkoutDetailSheet";

// Тренировки курса: прогресс 30 тренировок, выполненные, предстоящие, прошлые курсы
export function CourseView({ prog, profile, ecfg, today, setWDetail }: { prog: Prog; profile: Profile | null; ecfg: Cfg; today: string; setWDetail: (w: WDetail) => void }) {
  const { crs, fullLog, upc } = courseView(prog, today);
  const dl = (ds: string) => dayLabel(ds, today);
  const gl: Goal = prog.goal ?? profile?.goal ?? "mass";
  return (
    <>
          <section className="card">
            <small>Курс {crs.n + 1} · {profile ? GOALS[profile.goal] : "Для зала"}</small>
            <h2>{prog.title}</h2>
            <small>Выполнено {fullLog.length} из 30</small>
            <div className="meter"><i style={{ width: `${(fullLog.length / 30) * 100}%` }} /></div>
            <p className="hint left">Блок {crs.n + 1}: {ecfg.sets} подх. · {ecfg.reps[gl][0]}–{ecfg.reps[gl][1]} повторений · отдых {ecfg.rest} с. После 30-й тренировки программа перестроится, а уровень вырастет.</p>
          </section>
          {fullLog.map((l, i) => <button key={l.date + i} className="wrow done" onClick={() => setWDetail({ k: i + 1, date: l.date, idx: l.idx, log: l })}><span className="ring ok"><em><Check /></em></span><span className="wt"><small>{i + 1} тренировка · {dl(l.date)}</small><b>{l.title}</b></span><small>+{l.xp} XP</small></button>)}
          {upc(30 - fullLog.length).map((u, i) => <button key={u.date} className="wrow fut" onClick={() => setWDetail({ k: u.k, date: u.date, idx: u.idx })}>{ringOf(0)}<span className="wt"><small>{u.k} тренировка · {dl(u.date)}</small><b>{prog.days[u.idx]?.title}</b></span>{i === 0 && <i className="dot" />}</button>)}
          {crs.prev.map(pc => <details className="card" key={pc.n}><summary>Курс {pc.n + 1} · {pc.log.filter(l => l.full).length} из 30</summary><ul className="list">{pc.log.map((l, i) => <li key={i} className="prow"><div><b>{l.title}</b><small>{l.date} · {l.sets}/{l.of} подходов · +{l.xp} XP</small></div></li>)}</ul></details>)}
    </>
  );
}
