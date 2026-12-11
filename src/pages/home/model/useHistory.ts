"use client";

import { useEffect, useMemo, useState } from "react";
import { buildPrevMap, fetchWorkouts, loadLocal, sendWorkout, type WLog } from "@/entities/workout";
import { ymd } from "@/shared/lib/date";
import type { Me } from "@/entities/user";

const PQ = "iron-log-pending";
export const queueWorkout = (payload: unknown) => localStorage.setItem(PQ, JSON.stringify([...JSON.parse(localStorage.getItem(PQ) || "[]"), payload]));

// История тренировок: вошедший — с сервера (плюс очередь неотправленных), гость — с устройства
export function useHistory(me: Me | null, pLoaded: boolean) {
  const [history, setHistory] = useState<WLog[]>([]);
  const loadHistory = () => fetchWorkouts().then(d => setHistory(Array.isArray(d) ? d : [])).catch(() => {});
  const flush = async () => {
    try {
      const q: unknown[] = JSON.parse(localStorage.getItem(PQ) || "[]"), left: unknown[] = [];
      for (const p of q) if (!(await sendWorkout(p))) left.push(p);
      localStorage.setItem(PQ, JSON.stringify(left));
      if (left.length < q.length) loadHistory();
    } catch {}
  };
  useEffect(() => {
    if (!pLoaded) return;
    if (me) { flush(); loadHistory(); } else setHistory(loadLocal());
  }, [pLoaded, me]);

  const prevMap = useMemo(() => buildPrevMap(history), [history]);
  const doneDays = useMemo(() => new Set(history.map(w => ymd(new Date(w.startedAt)))), [history]);
  return { history, setHistory, loadHistory, prevMap, doneDays };
}
