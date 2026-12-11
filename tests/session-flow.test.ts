import { describe, expect, it } from "vitest";
import { buildPrevMap, groupDone, mkEx, type Ex, type Session, type WLog } from "@/entities/workout";
import { afterRecord, canRemoveSet } from "@/features/track-sets/lib/flow";

const mk = (name: string, n: number, done: number, sg?: string): Ex => ({ ...mkEx({ name, muscle: "М", equipment: "Э", sg }, n), sets: Array.from({ length: n }, (_, i) => ({ id: `${name}${i}`, kg: "", reps: "", done: i < done })) });
const sess = (ex: Ex[], cur = 0): Session => ({ key: "k", startedAt: "2026-06-02T10:00:00Z", progId: "p", dayIdx: 0, title: "T", ex, cur });
const mark = (e: Ex, i: number) => e.sets.map((s, k) => (k === i ? { ...s, done: true } : s));

describe("что делать после записи подхода", () => {
  it("обычное упражнение: подход записан, остаёмся на нём", () => {
    const a = mk("a", 3, 0), s = sess([a, mk("b", 3, 0)]);
    expect(afterRecord(s, a, mark(a, 0))).toEqual({ type: "next", to: null, finish: false });
  });
  it("последний подход упражнения → следующее невыполненное по кругу", () => {
    const a = mk("a", 2, 1), s = sess([a, mk("b", 2, 2), mk("c", 2, 0)]);
    expect(afterRecord(s, a, mark(a, 1))).toEqual({ type: "next", to: 2, finish: false });
  });
  it("всё выполнено → предложить завершить", () => {
    const a = mk("a", 2, 1), s = sess([a, mk("b", 2, 2)]);
    expect(afterRecord(s, a, mark(a, 1))).toEqual({ type: "next", to: null, finish: true });
  });
  it("суперсет: после подхода первого — сразу ко второму без отдыха, после второго — обратно к первому", () => {
    const a = mk("a", 2, 0, "g"), b = mk("b", 2, 0, "g"), s0 = sess([a, b, mk("c", 2, 0)], 0);
    expect(afterRecord(s0, a, mark(a, 0), b)).toEqual({ type: "partner", to: 1 });
    const a1 = { ...a, sets: mark(a, 0) }, s1 = sess([a1, b, mk("c", 2, 0)], 1);
    expect(afterRecord(s1, b, mark(b, 0), a1)).toEqual({ type: "next", to: 0, finish: false });
  });
  it("суперсет: пара закончена → переходим к следующему упражнению", () => {
    const a = mk("a", 1, 1, "g"), b = mk("b", 1, 0, "g"), s = sess([a, b, mk("c", 2, 0)], 1);
    expect(afterRecord(s, b, mark(b, 0), a)).toEqual({ type: "next", to: 2, finish: false });
  });
  it("убрать подход можно, только если последний не выполнен (у обоих в суперсете)", () => {
    expect(canRemoveSet(mk("a", 3, 1))).toBe(true);
    expect(canRemoveSet(mk("a", 1, 0))).toBe(false);
    expect(canRemoveSet(mk("a", 3, 3))).toBe(false);
    expect(canRemoveSet(mk("a", 3, 1, "g"), mk("b", 3, 3, "g"))).toBe(false);
  });
});

const w = (id: string, at: string, sets: Partial<WLog["sets"][number]>[]): WLog => ({ id, sessionKey: id, title: "T", programSlug: "p", note: null, startedAt: at, finishedAt: null, sets: sets.map((s, i) => ({ id: `${id}${i}`, exerciseName: "Жим", exerciseOrder: 0, exerciseNote: null, setType: "working", weight: 50, reps: 8, completed: true, order: i, ...s })) });
describe("история: прошлые подходы и группировка", () => {
  it("prevMap берёт самую свежую тренировку (история отсортирована от новых) и только выполненные рабочие подходы", () => {
    const m = buildPrevMap([w("new", "2026-06-02", [{ weight: 60 }, { weight: 62, reps: 6 }, { completed: false, weight: 99 }, { setType: "warmup", weight: 20 }]), w("old", "2026-05-01", [{ weight: 40 }])]);
    expect(m["Жим"]).toEqual([{ kg: "60", reps: "8" }, { kg: "62", reps: "6" }]);
  });
  it("старые упражнения тоже попадают в prevMap", () => {
    const m = buildPrevMap([w("new", "2026-06-02", [{ exerciseName: "Тяга" }]), w("old", "2026-05-01", [{ exerciseName: "Жим", weight: 40 }])]);
    expect(Object.keys(m).sort()).toEqual(["Жим", "Тяга"]);
  });
  it("groupDone группирует выполненные подходы по упражнению", () => {
    const { done, groups } = groupDone(w("x", "2026-06-02", [{}, { exerciseName: "Тяга" }, { completed: false }]));
    expect(done).toHaveLength(2);
    expect(Object.keys(groups)).toEqual(["Жим", "Тяга"]);
  });
});
