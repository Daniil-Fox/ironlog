import type { WLog } from "../model/types";

// Гость работает только локально: история тренировок хранится в браузере и не уходит на сервер
export const LH = "iron-log-history";
export const loadLocal = (): WLog[] => { try { const d = JSON.parse(localStorage.getItem(LH) || "[]"); return Array.isArray(d) ? d : []; } catch { return []; } };
export const saveLocal = (p: any) => {
  const sets = (p.exercises as any[]).flatMap((e, ei) => (e.sets as any[]).map((s, o) => ({ id: `${p.sessionKey}-${ei}-${o}`, exerciseName: String(e.name), exerciseOrder: Number.isInteger(e.exerciseOrder) ? e.exerciseOrder : ei, exerciseNote: e.note || null, setType: s.setType === "warmup" ? "warmup" : "working", weight: Number(s.weight) || 0, reps: Number(s.reps) || 0, completed: !!s.completed, order: o })));
  const log: WLog = { id: p.sessionKey, sessionKey: p.sessionKey, title: p.title, programSlug: p.programSlug, note: p.note || null, startedAt: p.startedAt, finishedAt: p.finishedAt ?? null, sets };
  const all = [log, ...loadLocal().filter(w => w.sessionKey !== log.sessionKey)].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  try { localStorage.setItem(LH, JSON.stringify(all)); return true; } catch { return false; }
};
