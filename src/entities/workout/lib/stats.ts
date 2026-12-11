import type { WLog } from "../model/types";

// Последние выполненные рабочие подходы по каждому упражнению: «прошлый раз» и опора для прогрессии
export function buildPrevMap(history: WLog[]): Record<string, { kg: string; reps: string }[]> {
  const m: Record<string, { kg: string; reps: string }[]> = {};
  for (const w of history) {
    const g: Record<string, WLog["sets"]> = {};
    for (const s of w.sets ?? []) if (s.completed && s.setType === "working") (g[s.exerciseName] ??= []).push(s);
    for (const n in g) if (!m[n]) m[n] = g[n].map(s => ({ kg: String(s.weight), reps: String(s.reps) }));
  }
  return m;
}

// Выполненные подходы тренировки, сгруппированные по упражнению
export function groupDone(w: WLog) {
  const done = (w.sets ?? []).filter(s => s.completed), groups: Record<string, WLog["sets"]> = {};
  done.forEach(s => (groups[s.exerciseName] ??= []).push(s));
  return { done, groups };
}
