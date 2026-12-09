import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ahead, cyc, fromPreset, isFull, planOv, CATALOG, type Prog } from "@/entities/program";

// Сегодня — вторник 2026-06-02 (в 12:00, чтобы не зависеть от часового пояса)
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 5, 2, 12, 0, 0)); });
afterEach(() => vi.useRealTimers());

const day = (n: number) => ({ title: `Д${n}`, ex: [] });
// график «тренировка / отдых» через день, старт в понедельник 1 июня
const prog = (over: Partial<Prog> = {}): Prog => ({ id: "p", title: "P", cycle: [true, false], start: "2026-06-01", days: [day(0), day(1), day(2)], ...over });

describe("график тренировка / отдых", () => {
  it("cyc: день старта — тренировка, дальше чередование", () => {
    const p = prog();
    expect([cyc(p, 20605), cyc(p, 20606), cyc(p, 20607)]).toEqual([true, false, true]); // 1, 2, 3 июня
  });
  it("cyc: даты до старта считаются назад по циклу", () => {
    expect(cyc(prog(), 20604)).toBe(false); // 31 мая
    expect(cyc(prog(), 20603)).toBe(true); // 30 мая
  });
});

describe("planOv: расписание на дату", () => {
  it("будущая тренировка берёт следующий день по очереди", () => {
    const p = prog();
    expect(planOv(p, "2026-06-03")).toEqual({ train: true, idx: 0, ov: false });
    expect(planOv(p, "2026-06-05")).toEqual({ train: true, idx: 1, ov: false }); // между сегодня и 5 июня одна тренировка (3 июня)
    expect(planOv(p, "2026-06-07")).toEqual({ train: true, idx: 2, ov: false });
  });
  it("очередь p.q сдвигает индекс, цикл по кругу", () => {
    expect(planOv(prog({ q: 2 }), "2026-06-03").idx).toBe(2);
    expect(planOv(prog({ q: 2 }), "2026-06-05").idx).toBe(0);
  });
  it("день отдыха по графику", () => expect(planOv(prog(), "2026-06-04")).toEqual({ train: false, idx: 0, ov: false }));
  it("ручная правка: тренировка с ограничением индекса и отдых", () => {
    expect(planOv(prog({ ov: { "2026-06-04": 1 } }), "2026-06-04")).toEqual({ train: true, idx: 1, ov: true });
    expect(planOv(prog({ ov: { "2026-06-04": 9 } }), "2026-06-04").idx).toBe(2);
    expect(planOv(prog({ ov: { "2026-06-03": -1 } }), "2026-06-03")).toEqual({ train: false, idx: 0, ov: true });
  });
  it("useOv=false игнорирует ручные правки", () => {
    expect(planOv(prog({ ov: { "2026-06-03": -1 } }), "2026-06-03", false)).toEqual({ train: true, idx: 0, ov: false });
  });
  it("дни с ручной правкой не занимают очередь", () => {
    expect(ahead(prog(), "2026-06-05")).toBe(1);
    expect(ahead(prog({ ov: { "2026-06-03": 0 } }), "2026-06-05")).toBe(0);
  });
  it("прошедшая тренировка: индекс из журнала курса, иначе -1", () => {
    const item = { date: "2026-06-01", idx: 2, title: "Д2", full: true, sets: 9, of: 9, xp: 100, ex: [] as [string, string][] };
    const withLog = prog({ course: { n: 1, log: [item], prev: [] } });
    expect(planOv(withLog, "2026-06-01")).toEqual({ train: true, idx: 2, ov: false });
    expect(planOv(prog(), "2026-06-01")).toEqual({ train: true, idx: -1, ov: false });
  });
  it("выполненная сегодня тренировка не стоит в очереди", () => {
    const today = { date: "2026-06-02", idx: 0, title: "Д0", full: true, sets: 3, of: 3, xp: 50, ex: [] as [string, string][] };
    const p = prog({ cycle: [true], course: { n: 1, log: [today], prev: [] } }); // тренировка каждый день
    expect(isFull(p, "2026-06-02")).toBe(true);
    expect(planOv(p, "2026-06-03")).toEqual({ train: true, idx: 0, ov: false });
    expect(planOv(p, "2026-06-04")).toEqual({ train: true, idx: 1, ov: false });
  });
});

describe("fromPreset", () => {
  it("копирует программу по значению: правки каталога не меняют пользовательскую", () => {
    const src = CATALOG[0], p = fromPreset(src);
    expect(p.src).toBe(src.id);
    expect(p.days).toEqual(src.days);
    expect(p.days).not.toBe(src.days);
    expect(p.days[0].ex[0]).not.toBe(src.days[0].ex[0]);
  });
  it("недельный график стартует с понедельника, короткий цикл — с сегодняшнего дня", () => {
    const weekly = CATALOG.filter(c => c.cycle.length === 7);
    expect(weekly.length).toBe(CATALOG.length); // в каталоге все графики недельные
    for (const c of weekly) expect(fromPreset(c).start).toBe("2026-06-01");
    expect(fromPreset({ ...CATALOG[0], cycle: [true, false, true] }).start).toBe("2026-06-02");
  });
});
