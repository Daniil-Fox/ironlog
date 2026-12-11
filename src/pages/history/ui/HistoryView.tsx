"use client";

import { useState } from "react";
import { Pic, InfoBtn } from "@/shared/ui";
import { volume, type WLog } from "@/entities/workout";

// История тренировок: неделя в цифрах и список с раскрытием по упражнениям
export function HistoryView({ history, mOf, showInfo }: { history: WLog[]; mOf: (name: string) => string[] | undefined; showInfo: (name: string, muscle?: string, equipment?: string) => void }) {
  const [openId, setOpenId] = useState("");
  const week = history.filter(w => Date.now() - new Date(w.startedAt).getTime() < 7 * 864e5);
  return (
    <>
        <h1>История</h1>
        <div className="stats"><div><b>{week.length}</b><small>за 7 дней</small></div><div><b>{week.reduce((n, w) => n + volume((w.sets ?? []).filter((s: any) => s.setType !== "warmup")), 0).toLocaleString("ru-RU")}</b><small>кг объём</small></div></div>
        {!history.length && <p className="hint">Пока пусто. Завершённые тренировки появятся здесь.</p>}
        {history.map(w => {
          const done = (w.sets ?? []).filter((s: any) => s.completed);
          const groups: Record<string, any[]> = {};
          done.forEach((s: any) => (groups[s.exerciseName] ??= []).push(s));
          const mins = w.finishedAt ? Math.round((new Date(w.finishedAt).getTime() - new Date(w.startedAt).getTime()) / 60000) : 0;
          return (
            <article className="card hist" key={w.id}>
              <button onClick={() => setOpenId(openId === w.id ? "" : w.id)}>
                <div><b>{w.title}</b><small>{new Date(w.startedAt).toLocaleDateString("ru-RU", { day: "numeric", month: "short" })} · {done.length} подх.{mins > 0 && mins < 600 ? ` · ${mins} мин` : ""}</small></div>
                <span className="vol">{volume(done.filter((s: any) => s.setType !== "warmup")).toLocaleString("ru-RU")} кг</span>
              </button>
              {openId === w.id && <ul className="list">{Object.entries(groups).map(([n, ss]) => <li className="prow" key={n}><Pic m={mOf(n)} /><div><b>{n}</b><small>{ss.map((s: any) => `${s.weight}×${s.reps}`).join("  ·  ")}</small></div><InfoBtn onClick={() => showInfo(n)} /></li>)}</ul>}
            </article>
          );
        })}
    </>
  );
}
