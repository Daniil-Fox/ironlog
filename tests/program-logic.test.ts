import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { changeSets, clearOverride, completeWorkout, dayFromSession, editDay, setDayChoice, toggleSuperset, upcoming, type LogItem, type Prog, type Tpl } from "@/entities/program";
import { lvlOf, T } from "@/entities/progress";

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 5, 2, 12)); }); // вторник 2 июня 2026
afterEach(() => vi.useRealTimers());

const ex = (name: string, extra: Partial<Tpl> = {}): Tpl => ({ name, muscle: "М", equipment: "Э", ...extra });
const prog = (over: Partial<Prog> = {}): Prog => ({ id: "p", title: "P", cycle: [true, false], start: "2026-06-01", days: [{ title: "A", ex: [] }, { title: "B", ex: [] }, { title: "C", ex: [] }], ...over });
const item = (over: Partial<LogItem> = {}): LogItem => ({ date: "2026-06-02", idx: 0, title: "A", full: true, sets: 9, of: 9, xp: 100, ex: [], ...over });

describe("правки упражнений дня", () => {
  it("editDay чинит «битые» суперсеты после правки", () => {
    const p = prog({ days: [{ title: "A", ex: [ex("a", { sg: "x" }), ex("b", { sg: "x" }), ex("c")] }] });
    const r = editDay(p, 0, xs => xs.filter(e => e.name !== "b")); // у «a» не осталось пары
    expect(r.days[0].ex.map(e => e.sg)).toEqual([undefined, undefined]);
  });
  it("changeSets: 1–8 подходов, у суперсета меняются оба", () => {
    const xs = [ex("a", { sg: "x", ns: 3 }), ex("b", { sg: "x", ns: 3 }), ex("c")];
    expect(changeSets(xs, 0, 1, 3).map(e => e.ns)).toEqual([4, 4, undefined]);
    expect(changeSets(xs, 2, -5, 3)[2].ns).toBe(1);
    expect(changeSets(xs, 2, 99, 3)[2].ns).toBe(8);
  });
  it("toggleSuperset: связать → число подходов выравнивается по большему, разорвать, чужую пару не трогать", () => {
    const xs = [ex("a", { ns: 2 }), ex("b", { ns: 4 }), ex("c")];
    const linked = toggleSuperset(xs, 0, 3, () => "g1");
    expect(linked.map(e => [e.sg, e.ns])).toEqual([["g1", 4], ["g1", 4], [undefined, undefined]]);
    expect(toggleSuperset(linked, 0, 3).map(e => e.sg)).toEqual([undefined, undefined, undefined]);
    expect(toggleSuperset(linked, 1, 3, () => "g2")).toEqual(linked); // b уже в паре с a — c не присоединить
    expect(toggleSuperset(xs, 2, 3)).toEqual(xs); // нет соседа справа
  });
  it("dayFromSession: число подходов запоминается, только если оно необычное", () => {
    const p = prog({ days: [{ title: "A", ex: [ex("old")] }, { title: "B", ex: [] }] });
    const r = dayFromSession(p, 0, [{ ...ex("a"), sets: [1, 2, 3] }, { ...ex("b", { ns: 3 }), sets: [1, 2, 3] }, { ...ex("c"), sets: [1, 2, 3, 4] }], 3);
    expect(r.days[0].ex.map(e => [e.name, e.ns])).toEqual([["a", undefined], ["b", 3], ["c", 4]]);
    expect(r.days[1]).toEqual(p.days[1]);
  });
});

describe("ручная правка расписания", () => {
  const p = prog(); // тренировки 1,3,5… июня; очередь q=0
  it("отдых: на этот день / со сдвигом очереди", () => {
    expect(setDayChoice(p, "2026-06-03", -1, false)).toMatchObject({ ov: { "2026-06-03": -1 }, q: 0 });
    expect(setDayChoice(p, "2026-06-03", -1, true)).toMatchObject({ ov: { "2026-06-03": -1 }, q: 1 });
  });
  it("тренировка только на этот день", () => expect(setDayChoice(p, "2026-06-04", 2, false)).toMatchObject({ ov: { "2026-06-04": 2 }, q: 0 }));
  it("со сдвигом на тренировочном дне: правка снимается, меняется очередь", () => {
    expect(setDayChoice(prog({ ov: { "2026-06-03": 1 } }), "2026-06-03", 2, true)).toMatchObject({ ov: {}, q: 2 });
  });
  it("со сдвигом на дне отдыха: день становится тренировочным, очередь выравнивается", () => {
    const r = setDayChoice(p, "2026-06-04", 0, true);
    expect(r.ov).toEqual({ "2026-06-04": 0 });
    expect(r.q).toBe(2); // до 4 июня одна плановая тренировка (3 июня) → ((0 − 1) mod 3)
  });
  it("не мутирует исходную программу; clearOverride", () => {
    const before = JSON.stringify(p);
    setDayChoice(p, "2026-06-03", -1, true);
    expect(JSON.stringify(p)).toBe(before);
    expect(clearOverride(prog({ ov: { "2026-06-03": -1, "2026-06-05": 1 } }), "2026-06-03").ov).toEqual({ "2026-06-05": 1 });
  });
});

describe("ближайшие тренировки", () => {
  it("с нумерацией и без выполненной сегодня", () => {
    expect(upcoming(prog(), "2026-06-02", false, 0, 3)).toEqual([{ date: "2026-06-03", idx: 0, k: 1 }, { date: "2026-06-05", idx: 1, k: 2 }, { date: "2026-06-07", idx: 2, k: 3 }]);
  });
  it("выполненная сегодня тренировка пропускается, номера продолжаются", () => {
    vi.setSystemTime(new Date(2026, 5, 3, 12)); // среда 3 июня — тренировочный день, уже выполненный
    const p = prog({ course: { n: 0, log: [item({ date: "2026-06-03", idx: 0 })], prev: [] } });
    expect(upcoming(p, "2026-06-03", true, 1, 2)).toEqual([{ date: "2026-06-05", idx: 0, k: 2 }, { date: "2026-06-07", idx: 1, k: 3 }]);
  });
  it("нет тренировочных дней → пусто", () => expect(upcoming(prog({ cycle: [false, false] }), "2026-06-02", false, 0, 3)).toEqual([]));
});

describe("completeWorkout: курс из 30 тренировок", () => {
  it("полная тренировка по очереди двигает очередь и пишет журнал", () => {
    const r = completeWorkout(prog(), 0, item(), 100, 500, 0);
    expect(r).toMatchObject({ base: 600, finished: false, level: 1, block: 1 });
    const p = r.apply(prog());
    expect(p.q).toBe(1);
    expect(p.course).toMatchObject({ n: 0, lvl0: 1 });
    expect(p.course!.log).toHaveLength(1);
  });
  it("неполная или внеочередная тренировка очередь не двигает", () => {
    expect(completeWorkout(prog(), 0, item({ full: false }), 10, 0, 0).apply(prog()).q).toBe(0);
    expect(completeWorkout(prog(), 2, item({ idx: 2 }), 10, 0, 0).apply(prog()).q).toBe(0);
  });
  it("очередь заворачивается по кругу", () => expect(completeWorkout(prog({ q: 2 }), 2, item({ idx: 2 }), 10, 0, 0).apply(prog({ q: 2 })).q).toBe(0));
  it("30-я полная тренировка гарантированно поднимает уровень и открывает следующий блок", () => {
    const log = Array.from({ length: 29 }, (_, i) => item({ date: `2026-05-${String(i + 1).padStart(2, "0")}` }));
    const pr = prog({ course: { n: 0, log, prev: [] } });
    const r = completeWorkout(pr, 0, item(), 50, 100, 0);
    expect(r.finished).toBe(true);
    expect(r.base).toBe(T(2)); // lvl0 = 1 → минимум порог 2 уровня
    expect(r.level).toBe(2);
    const p = r.apply(pr);
    expect(p.course).toMatchObject({ n: 1, log: [], lvl0: 2 });
    expect(p.course!.prev).toHaveLength(1);
    expect(p.course!.prev[0].log).toHaveLength(30);
  });
  it("опыт за питание учитывается при гарантии уровня и не входит в базу", () => {
    const log = Array.from({ length: 29 }, () => item());
    const r = completeWorkout(prog({ course: { n: 0, log, prev: [], lvl0: 1 } }), 0, item(), 10, 100, 500);
    expect(r.base).toBe(T(2) - 500);
    expect(lvlOf(r.base + 500)).toBe(2);
  });
  it("на максимальном уровне гарантии нет", () => {
    const log = Array.from({ length: 29 }, () => item());
    const r = completeWorkout(prog({ course: { n: 3, log, prev: [], lvl0: 10 } }), 0, item(), 10, 1000, 0);
    expect(r.base).toBe(1010);
    expect(r.block).toBe(4);
  });
});
