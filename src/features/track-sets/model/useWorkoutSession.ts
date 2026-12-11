"use client";

import { useEffect, useState } from "react";
import { fixSg, type Prog, type Tpl } from "@/entities/program";
import { mkEx, mkSet, type Ex, type Session } from "@/entities/workout";
import { suggest } from "@/entities/exercise";
import type { Cfg, Profile } from "@/entities/user";
import { afterRecord, canRemoveSet } from "../lib/flow";

type Deps = {
  session: Session | null; setSession: (f: Session | null | ((s: Session | null) => Session | null)) => void;
  prevMap: Record<string, { kg: string; reps: string }[]>;
  goalProfile: Profile | null; // профиль с целью активной программы
  ecfg: Cfg; // настройки с учётом блока курса
  notify: (msg: string) => void;
};

// Идущая тренировка: текущее упражнение, запись подходов, отдых, суперсеты
export function useWorkoutSession({ session, setSession, prevMap, goalProfile, ecfg, notify }: Deps) {
  const [open, setOpen] = useState(false);
  const [rest, setRest] = useState<{ end: number; len: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [kg, setKg] = useState(0), [reps, setReps] = useState(8);
  const [listOpen, setListOpen] = useState(false), [finishOpen, setFinishOpen] = useState(false), [updatePlan, setUpdatePlan] = useState(true);

  const active = !!session || !!rest;
  useEffect(() => { if (!active) return; const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id); }, [active]);
  useEffect(() => { if (rest && now >= rest.end) { navigator.vibrate?.(200); setRest(null); } }, [now, rest]);

  const ex = session?.ex[session.cur];
  const si = ex ? ex.sets.findIndex(s => !s.done) : -1;
  const sg = ex ? suggest(ex, Math.max(si, 0), prevMap[ex.name], goalProfile, ecfg) : null;
  const partner = ex?.sg && session ? session.ex.find(e => e.id !== ex.id && e.sg === ex.sg) : undefined;
  useEffect(() => {
    if (!ex || si < 0 || !sg) return;
    const last = [...ex.sets].reverse().find(s => s.done), cs = ex.sets[si];
    setKg(Number(cs.kg || last?.kg) || sg.kg); setReps(Number(cs.reps || last?.reps) || sg.reps);
  }, [ex?.id, si, goalProfile, ecfg.step]);

  const upd = (fn: (s: Session) => Session) => setSession(s => (s ? fn(s) : s));
  const patchEx = (id: string, fn: (e: Ex) => Ex) => upd(s => ({ ...s, ex: s.ex.map(e => (e.id === id ? fn(e) : e)) }));
  const select = (i: number) => upd(s => ({ ...s, cur: i }));

  const startFor = (p: Prog, idx: number) => {
    const d = p.days[idx]; if (!d?.ex.length) return notify("В этом дне нет упражнений");
    setSession({ key: `s-${crypto.randomUUID()}`, startedAt: new Date().toISOString(), progId: p.id, dayIdx: idx, title: d.title, ex: fixSg(d.ex).map(x => mkEx(x, ecfg.sets)), cur: 0 });
    setOpen(true);
  };
  const record = () => {
    if (!session || !ex || si < 0 || reps < 1) return;
    const sets = ex.sets.map((s, i) => (i === si ? { ...s, kg: String(kg), reps: String(reps), done: true } : s));
    patchEx(ex.id, e => ({ ...e, sets }));
    const step = afterRecord(session, ex, sets, partner);
    // Суперсет: записали подход первого, сразу переходим ко второму без отдыха
    if (step.type === "partner") { setTimeout(() => select(step.to), 450); return; }
    setRest({ end: Date.now() + ecfg.rest * 1000, len: ecfg.rest });
    if (step.finish) { setTimeout(() => setFinishOpen(true), 450); return; }
    if (step.to !== null) setTimeout(() => select(step.to!), 450);
  };
  // в суперсете подходы добавляются и убираются у обоих упражнений сразу: их число всегда равно
  const pairIds = (e: Ex) => new Set([e.id, ...(partner ? [partner.id] : [])]);
  const addSet = () => ex && upd(s => { const ids = pairIds(ex); return { ...s, ex: s.ex.map(e => (ids.has(e.id) ? { ...e, sets: [...e.sets, mkSet()] } : e)) }; });
  const rmSet = () => ex && upd(s => { const ids = pairIds(ex); return { ...s, ex: s.ex.map(e => (ids.has(e.id) ? { ...e, sets: e.sets.slice(0, -1) } : e)) }; });
  const undoSet = (exId: string, setId: string) => patchEx(exId, e => ({ ...e, sets: e.sets.map(x => (x.id === setId ? { ...x, done: false } : x)) }));
  const replaceExercise = (id: string, tp: Tpl) => patchEx(id, e => ({ ...e, ...tp, sets: e.sets.map(x => ({ ...x, kg: "", reps: "", done: false })) }));
  const addExercise = (tp: Tpl) => upd(s => ({ ...s, ex: [...s.ex, mkEx(tp, ecfg.sets)] }));
  const reset = () => { setSession(null); setOpen(false); setFinishOpen(false); setRest(null); };

  const allSets = session?.ex.flatMap(e => e.sets) ?? [];
  const elapsed = session ? Math.max(0, Math.floor((now - new Date(session.startedAt).getTime()) / 1000)) : 0;
  return {
    session, ex, si, sg, partner, open, setOpen, rest, setRest, kg, setKg, reps, setReps,
    listOpen, setListOpen, finishOpen, setFinishOpen, updatePlan, setUpdatePlan,
    startFor, record, addSet, rmSet, undoSet, select, patchEx, replaceExercise, addExercise, reset,
    canRm: !!ex && canRemoveSet(ex, partner),
    allSets, doneN: allSets.filter(s => s.done).length, elapsed,
    left: rest ? Math.max(0, Math.ceil((rest.end - now) / 1000)) : 0,
  };
}
export type WorkoutSession = ReturnType<typeof useWorkoutSession>;
