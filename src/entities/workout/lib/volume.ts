export const volume = (sets: { kg?: string; reps?: string | number; weight?: number; done?: boolean; completed?: boolean }[]) =>
  Math.round(sets.reduce((n, s) => ((s.done ?? s.completed) ? n + (Number(s.kg ?? s.weight) || 0) * (Number(s.reps) || 0) : n), 0));
