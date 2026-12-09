import type { Tpl } from "@/entities/program";

export type SetRow = { id: string; kg: string; reps: string; done: boolean };
export type Ex = Tpl & { id: string; sets: SetRow[] };
export type Session = { key: string; startedAt: string; progId: string; dayIdx: number; title: string; ex: Ex[]; cur: number };
export type WLog = { id: string; sessionKey: string; title: string; programSlug: string; note: string | null; startedAt: string; finishedAt: string | null; sets: { id: string; exerciseName: string; exerciseOrder: number; exerciseNote: string | null; setType: string; weight: number; reps: number; completed: boolean; order: number }[] };
