import { contrast, mix } from "@/shared/lib/theme";
import { LEVEL_COLORS, LEVEL_NAMES, MAX_LVL } from "@/shared/constants/levels";
import type { Cfg } from "@/entities/user";

export const namesOf = (c: Cfg): string[] => LEVEL_NAMES.map((d, i) => (Array.isArray(c.names) && typeof c.names[i] === "string" && c.names[i].trim()) || d);
export const levelName = (c: Cfg, lvl: number) => namesOf(c)[Math.min(MAX_LVL, Math.max(1, lvl)) - 1];
export const levelGrad = (lvl: number) => { const [a, b] = LEVEL_COLORS[Math.min(MAX_LVL, Math.max(1, lvl)) - 1]; return `linear-gradient(90deg,${a},${b})`; };

// Для карточек с белым текстом: каждый цвет градиента затемняется ровно настолько, чтобы контраст с белым был не меньше 4,6
const darken = (h: string) => { for (let t = 0.3; t < 0.9; t += 0.05) { const c = mix(h, "#000000", t); if (contrast(c, "#ffffff") >= 4.6) return c; } return mix(h, "#000000", 0.9); };
export const levelGradDark = (lvl: number) => { const [a, b] = LEVEL_COLORS[Math.min(MAX_LVL, Math.max(1, lvl)) - 1]; return `linear-gradient(135deg,${darken(a)},${darken(b)})`; };
