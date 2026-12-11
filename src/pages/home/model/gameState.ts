import { courseView, planOv, type Prog } from "@/entities/program";
import { dayXp, levelName, lvlOf, need, nutriXp, T } from "@/entities/progress";
import { targets } from "@/entities/food";
import type { Cfg, Profile } from "@/entities/user";
import type { Entry } from "@/features/track-nutrition";

// Опыт, уровень и питание за сегодня: собирается из программы, дневника питания и настроек
export function gameState(prog: Prog, profile: Profile | null, cfg: Cfg, diary: Record<string, Entry[]>, today: string) {
  const perWeek = (prog.cycle.filter(Boolean).length / prog.cycle.length) * 7;
  const tgtKcal = (ds: string) => (profile ? targets(profile, cfg, perWeek, planOv(prog, ds).train).kcal : null);
  const nx = nutriXp(diary, today, tgtKcal), totalXp = cfg.game.base + nx, lvl = lvlOf(totalXp);
  const te = diary[today] ?? [];
  const eat = te.reduce((a, e) => ({ k: a.k + (e.k * e.g) / 100, p: a.p + (e.p * e.g) / 100, f: a.f + (e.f * e.g) / 100, c: a.c + (e.c * e.g) / 100 }), { k: 0, p: 0, f: 0, c: 0 });
  return {
    perWeek, nx, totalXp, lvl, inLvl: totalXp - T(lvl), span: need(lvl), lname: levelName(cfg, lvl),
    nToday: dayXp(te.length, te.reduce((a, e) => a + (e.k * e.g) / 100, 0), tgtKcal(today)),
    eat, tNow: profile ? targets(profile, cfg, perWeek, courseView(prog, today).todayPlan.train) : null,
  };
}
