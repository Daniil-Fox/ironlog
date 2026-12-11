"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Sheet, Pic, InfoBtn } from "@/shared/ui";
import { ahead, clearOverride, planOv, setDayChoice, ssClass, type Prog } from "@/entities/program";
import { media } from "@/entities/exercise";
import { dnum, pad, WD, ymdN } from "@/shared/lib/date";

type Props = {
  prog: Prog; today: string; doneDays: Set<string>; hasSession: boolean;
  cal: { y: number; m: number }; setCal: (f: ((c: { y: number; m: number }) => { y: number; m: number }) | { y: number; m: number }) => void; sel: string; setSel: (ds: string) => void;
  onChange: (fn: (p: Prog) => Prog) => void; onStart: (dayIdx: number) => void; onChangeProgram: () => void; showInfo: (name: string, muscle?: string, equipment?: string) => void;
};

// Календарь тренировок: выбор даты, состав дня, ручная смена расписания дня
export function CalendarView({ prog, today, doneDays, hasSession, cal, setCal, sel, setSel, onChange, onStart, onChangeProgram, showInfo }: Props) {
  const [swapOpen, setSwapOpen] = useState(false), [swapPick, setSwapPick] = useState<number | null>(null);
  const selN = dnum(sel);
  const selPlan = planOv(prog, sel), selDay = prog.days[selPlan.idx], sch = planOv(prog, sel, false), aheadSel = ahead(prog, sel);
  const selShort = new Date(selN * 864e5).toLocaleDateString("ru-RU", { day: "numeric", month: "long", timeZone: "UTC" });
  let nextN = selN; for (let i = 1; i <= 30 && !planOv(prog, ymdN(nextN)).train; i++) nextN = selN + i;
  const nextPlan = planOv(prog, ymdN(nextN));
  const lead = (new Date(cal.y, cal.m, 1).getDay() + 6) % 7, dim = new Date(cal.y, cal.m + 1, 0).getDate();
  const cells = Array.from({ length: lead + dim }, (_, i) => (i < lead ? 0 : i - lead + 1));
  const moveCal = (d: number) => setCal(c => { const x = new Date(c.y, c.m + d, 1); return { y: x.getFullYear(), m: x.getMonth() }; });
  const sels = new Date(selN * 864e5).toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const closeSwap = () => { setSwapOpen(false); setSwapPick(null); };
  const chooseDay = (k: number) => {
    if ((k >= 0 && sch.train && sch.idx === k) || (k < 0 && !sch.train)) { onChange(p => clearOverride(p, sel)); closeSwap(); }
    else setSwapPick(k);
  };
  const applyDay = (k: number, shift: boolean) => { onChange(p => setDayChoice(p, sel, k, shift)); closeSwap(); };
  return (
    <>
          <button className="progbar" onClick={onChangeProgram}><span><small>Программа</small><b>{prog.title}</b></span><span className="link">Сменить</span></button>
        <section className="card cal">
          <div className="cal-h"><button className="icon" onClick={() => moveCal(-1)} aria-label="Назад"><ChevronLeft /></button><b>{new Date(cal.y, cal.m, 1).toLocaleDateString("ru-RU", { month: "long", year: "numeric" })}</b><button className="icon" onClick={() => moveCal(1)} aria-label="Вперёд"><ChevronRight /></button></div>
          <div className="cal-g">{WD.map(w => <small key={w}>{w}</small>)}
            {cells.map((d, i) => {
              if (!d) return <span key={i} />;
              const ds = `${cal.y}-${pad(cal.m + 1)}-${pad(d)}`, pl = planOv(prog, ds);
              return <button key={i} className={`day ${pl.train ? "t" : "r"}${ds === today ? " today" : ""}${ds === sel ? " sel" : ""}${pl.ov ? " ov" : ""}`} onClick={() => setSel(ds)}>{d}{doneDays.has(ds) && <i />}</button>;
            })}
          </div>
          <div className="legend"><span><i className="lt" />тренировка</span><span><i className="lr" />отдых</span><span><i className="ld" />выполнено</span><span><i className="lo" />изменено</span></div>
        </section>
        <section className="card" key={sel}>
          <div className="card-h"><div><small className="cap">{sels}</small><h2>{selPlan.train && selDay ? selDay.title : selPlan.train ? "Тренировка пропущена" : "День отдыха"}</h2></div>
            <button className="link" onClick={() => setSwapOpen(true)}>Изменить</button></div>
          {selPlan.train && selDay
            ? <ul className="list">{selDay.ex.map((x, i) => <li className={`prow ${ssClass(selDay.ex, i)}`} key={x.name + i}><Pic m={media(x)} /><div><b>{x.name}</b><small>{x.muscle} · {x.equipment}</small></div><InfoBtn onClick={() => showInfo(x.name, x.muscle, x.equipment)} /></li>)}</ul>
            : <p className="hint left">{selPlan.train ? "Эта тренировка по графику не была выполнена." : `Следующая тренировка: ${prog.days[nextPlan.idx]?.title ?? "—"}`}</p>}
          {sel !== today && <p className="hint left">Начать можно только сегодняшнюю тренировку. <button className="link" onClick={() => { setSel(today); setCal({ y: new Date().getFullYear(), m: new Date().getMonth() }); }}>К сегодня</button></p>}
        </section>
      {!hasSession && sel === today && <div className="cta">{selPlan.train
          ? <button className="btn wide" onClick={() => onStart(selPlan.idx)}>Начать тренировку</button>
          : <button className="btn wide" onClick={() => setSwapOpen(true)}>Выбрать тренировку</button>}</div>}
      {swapOpen && (
      <Sheet title={swapPick === null ? `Расписание · ${selShort}` : swapPick < 0 ? `Отдых · ${selShort}` : `«${prog.days[swapPick]?.title ?? ""}» · ${selShort}`} onClose={closeSwap}>
        {swapPick === null ? <>
          <ul className="list">
            {prog.days.map((d, i) => <li key={i}><button className="lrow" onClick={() => chooseDay(i)}><span><b>{d.title}{selPlan.train && selPlan.idx === i ? " ✓" : ""}</b><small>{d.ex.length} упражнений</small></span></button></li>)}
            <li><button className="lrow" onClick={() => chooseDay(-1)}><span><b>День отдыха{!selPlan.train ? " ✓" : ""}</b><small>Без тренировки</small></span></button></li>
          </ul>
          {selPlan.ov && <button className="btn ghost wide" onClick={() => { onChange(p => clearOverride(p, sel)); closeSwap(); }}>Вернуть по расписанию</button>}
        </> : swapPick < 0 ? <>
          <p className="hint left">По плану здесь «{prog.days[sch.idx]?.title ?? "тренировка"}». Она останется первой в очереди и перейдёт на следующий тренировочный день. Или можно пропустить её насовсем.</p>
          <button className="btn wide" onClick={() => applyDay(-1, false)}>Перенести на следующий тренировочный день</button>
          {sel >= today && sch.train && aheadSel === 0 && <button className="btn ghost wide" onClick={() => applyDay(-1, true)}>Пропустить и идти дальше по порядку</button>}
          <button className="link" onClick={() => setSwapPick(null)}>Назад</button>
        </> : <>
          <p className="hint left">{sel >= today && prog.days.length > 1 ? `Сдвинуть порядок: «${prog.days[swapPick]?.title}» станет ближайшей, дальше пойдёт ${[1, 2, 3].map(j => prog.days[(swapPick + j) % prog.days.length]?.title).join(" → ")}. Или заменить только этот день, очередь не изменится.` : "Заменить только этот день, очередь не изменится."}</p>
          {sel >= today && <button className="btn wide" onClick={() => applyDay(swapPick, true)}>Сдвинуть порядок</button>}
          <button className={sel >= today ? "btn ghost wide" : "btn wide"} onClick={() => applyDay(swapPick, false)}>Только на этот день</button>
          <button className="link" onClick={() => setSwapPick(null)}>Назад</button>
        </>}
      </Sheet>
      )}
    </>
  );
}
