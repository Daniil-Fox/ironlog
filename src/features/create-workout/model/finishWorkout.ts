import { completeWorkout, dayFromSession, type Course, type LogItem, type Prog } from "@/entities/program";
import { workoutXp } from "@/entities/progress";
import { loadLocal, saveLocal, sendWorkout, type Session, type WLog } from "@/entities/workout";
import type { Cfg, Goal, Profile } from "@/entities/user";
import { ymd } from "@/shared/lib/date";

// Итог тренировки: выполненные подходы и опыт
export function summarize(session: Session) {
  const done = session.ex.map(e => ({ ...e, sets: e.sets.filter(s => s.done) })).filter(e => e.sets.length);
  const allN = session.ex.reduce((a, e) => a + e.sets.length, 0), doneSets = done.reduce((a, e) => a + e.sets.length, 0);
  const fullEx = session.ex.filter(e => e.sets.length && e.sets.every(x => x.done)).length;
  return { done, allN, doneSets, xp: doneSets ? workoutXp(doneSets, fullEx, allN) : 0 };
}

export const logItemOf = (session: Session, s: ReturnType<typeof summarize>): LogItem => ({
  date: ymd(new Date(session.startedAt)), idx: session.dayIdx, title: session.title, full: s.doneSets / s.allN >= 0.8, sets: s.doneSets, of: s.allN, xp: s.xp,
  ex: s.done.map(e => [e.name, e.sets.map(x => `${x.kg}×${x.reps}`).join(" · ")] as [string, string]),
});

// Тело запроса POST /api/workouts (то же самое сохраняется в локальную историю гостя)
export const payloadOf = (session: Session, done: ReturnType<typeof summarize>["done"]) => ({
  sessionKey: session.key, title: session.title, programSlug: session.progId, startedAt: session.startedAt, finishedAt: new Date().toISOString(), note: "",
  exercises: done.map((e, i) => ({ name: e.name, exerciseOrder: i, note: "", sets: e.sets.map((s, o) => ({ setType: "working", weight: Number(s.kg) || 0, reps: Number(s.reps) || 0, completed: true, order: o })) })),
});

type Deps = {
  session: Session; updatePlan: boolean; programs: Prog[]; setProg: (id: string, fn: (p: Prog) => Prog) => void;
  cfg: Cfg; setCfg: (c: Cfg) => void; profile: Profile | null; nx: number; defSets: number;
  signedIn: boolean; setHistory: (h: WLog[]) => void; loadHistory: () => Promise<unknown>; queue: (payload: unknown) => void;
  notify: (msg: string) => void; onCourseDone: (info: { lvl: number; b: number; goal: Goal }) => void;
};

// Сохраняет тренировку: план дня, опыт и курс, затем история (сервер / очередь / устройство гостя)
export async function finishWorkout(d: Deps) {
  const { session } = d, s = summarize(session);
  if (d.updatePlan) d.setProg(session.progId, p => dayFromSession(p, session.dayIdx, session.ex, d.defSets));
  let gained = 0;
  if (s.doneSets) {
    const item = logItemOf(session, s), pr = d.programs.find(p => p.id === session.progId);
    if (pr) {
      const r = completeWorkout(pr, session.dayIdx, item, s.xp, d.cfg.game.base, d.nx);
      gained = s.xp;
      d.setProg(pr.id, r.apply);
      d.setCfg({ ...d.cfg, game: { base: r.base } });
      if (r.finished) d.onCourseDone({ lvl: r.level, b: r.block, goal: d.profile?.goal ?? "mass" });
    }
  }
  if (s.done.length) {
    const payload = payloadOf(session, s.done), xpNote = gained ? ` · +${gained} XP` : "";
    if (!d.signedIn) { if (saveLocal(payload)) { d.setHistory(loadLocal()); d.notify(`Тренировка сохранена на устройстве${xpNote}`); } else d.notify("Не удалось сохранить: нет места в хранилище браузера"); }
    else if (await sendWorkout(payload)) { await d.loadHistory(); d.notify(`Тренировка сохранена${xpNote}`); }
    else { d.queue(payload); d.notify("Нет связи — сохраню позже"); }
  }
}
