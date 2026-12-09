import type { Goal, Level } from "@/entities/user";

export type Tpl = { name: string; muscle: string; equipment: string; img?: string; img2?: string; ns?: number; sg?: string };
export type Day = { title: string; ex: Tpl[] };
export type LogItem = { date: string; idx: number; title: string; full: boolean; sets: number; of: number; xp: number; ex: [string, string][] };
export type Course = { n: number; log: LogItem[]; prev: { n: number; log: LogItem[] }[]; lvl0?: number };
export type Prog = { id: string; title: string; cycle: boolean[]; start: string; days: Day[]; rot?: { n: number; next: number }[]; ov?: Record<string, number>; course?: Course; q?: number; src?: string; level?: Level; goal?: Goal };
