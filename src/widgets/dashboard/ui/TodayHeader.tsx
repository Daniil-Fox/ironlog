"use client";

import { fmtLong } from "@/shared/lib/date";

export type DeskTab = "desk" | "course" | "cal";

// Заголовок вкладки «Сегодня»: дата, баннер идущей тренировки, переключатель рабочий стол / тренировки / календарь
export function TodayHeader({ session, open, setOpen, elapsed, doneN, totalSets, dtab, setDtab }: {
  session: { title: string } | null; open: boolean; setOpen: (v: boolean) => void; elapsed: number; doneN: number; totalSets: number; dtab: DeskTab; setDtab: (t: DeskTab) => void;
}) {
  return (
    <>
        <p className="date">{new Date().toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" })}</p>
        <h1>Сегодня</h1>
        {session && !open && <button className="resume" onClick={() => setOpen(true)}><span><b>Тренировка идёт</b><small>{session.title} · {fmtLong(elapsed)} · {doneN}/{totalSets}</small></span><span className="btn sm">Продолжить</span></button>}
        <div className="chips dtabs">{([["desk", "Рабочий стол"], ["course", "Тренировки"], ["cal", "Календарь"]] as const).map(([k, l]) => <button key={k} className={dtab === k ? "on" : ""} onClick={() => setDtab(k)}>{l}</button>)}</div>
    </>
  );
}
