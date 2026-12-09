import { describe, expect, it } from "vitest";
import { exerciseLibrary } from "@/entities/exercise";
import { CATALOG, forMe, isSafeMode, rx } from "@/entities/program";
import { CATS, FOODS } from "@/entities/food";
import { LOCAL_MEDIA } from "@/entities/exercise";
import { DEFAULT_CFG, type Profile } from "@/entities/user";

// Эти проверки охраняют данные, которые на этапе 4 переедут из исходников в БД: счётчики должны сойтись.
describe("встроенные каталоги (контрольные счётчики для миграции)", () => {
  it("упражнения: 101 запись, 96 уникальных названий", () => {
    expect(exerciseLibrary).toHaveLength(101);
    expect(new Set(exerciseLibrary.map(i => i.name)).size).toBe(96);
  });
  it("категории упражнений: 6 групп", () => {
    expect([...new Set(exerciseLibrary.map(i => i.category))].sort()).toEqual(["Грудь", "Кор", "Ноги", "Плечи", "Руки", "Спина"]);
  });
  it("программы: 11 пресетов, 37 дней, 200 упражнений; все есть в библиотеке", () => {
    const names = new Set(exerciseLibrary.map(i => i.name));
    expect(CATALOG).toHaveLength(11);
    expect(CATALOG.reduce((a, p) => a + p.days.length, 0)).toBe(37);
    const refs = CATALOG.flatMap(p => p.days.flatMap(d => d.ex));
    expect(refs).toHaveLength(200);
    for (const e of refs) expect(names.has(e.name), e.name).toBe(true);
  });
  it("у пресета число тренировок в неделю равно числу true в цикле", () => {
    for (const p of CATALOG) expect(p.perWeek).toBe(p.cycle.filter(Boolean).length);
  });
  it("продукты: 203, id уникальны, категории из справочника, КБЖУ неотрицательны", () => {
    expect(FOODS).toHaveLength(203);
    expect(new Set(FOODS.map(f => f.id)).size).toBe(203);
    expect(CATS).toHaveLength(16);
    for (const f of FOODS) {
      expect(CATS, f.name).toContain(f.cat);
      for (const v of [f.kcal, f.p, f.f, f.c]) expect(v, f.name).toBeGreaterThanOrEqual(0);
    }
  });
  it("медиа: 16 упражнений, у каждого 2 кадра, все названия есть в библиотеке", () => {
    const names = new Set(exerciseLibrary.map(i => i.name));
    expect(Object.keys(LOCAL_MEDIA)).toHaveLength(16);
    for (const [n, m] of Object.entries(LOCAL_MEDIA)) { expect(names.has(n), n).toBe(true); expect(m).toHaveLength(2); }
  });
});

describe("подбор программ «Для меня»", () => {
  const p: Profile = { sex: "m", age: 30, height: 180, weight: 80, goal: "mass", level: "amateur" };
  it("безопасный режим: новички, до 18 и после 50", () => {
    expect([isSafeMode(p), isSafeMode({ ...p, age: 55 }), isSafeMode({ ...p, age: 17 }), isSafeMode({ ...p, level: "beginner" })]).toEqual([false, true, true, true]);
  });
  it("rx для массы: 3 подхода, 8–12 базовые, 10–14 изолирующие", () => {
    expect(rx("mass", DEFAULT_CFG)).toEqual({ sets: 3, reps: [8, 12], iso: [10, 14], rest: 120 });
  });
  it("новичок получает фуллбади без тяжёлых осевых движений", () => {
    const r = forMe({ ...p, level: "beginner" }, DEFAULT_CFG);
    expect(r.map(x => x.id)).toEqual(["me-fb-start", "me-ul4"]);
    const all = r.flatMap(x => x.days.flatMap(d => d.ex.map(e => e.name)));
    expect(all).not.toContain("Приседания со штангой");
    expect(all).not.toContain("Жим штанги лёжа");
  });
});
