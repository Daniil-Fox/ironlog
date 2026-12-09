import { describe, expect, it } from "vitest";
import { DEFAULT_CFG, type Profile } from "@/entities/user";
import { erng, isCompound, startKg, suggest } from "@/entities/exercise";

const p: Profile = { sex: "m", age: 30, height: 180, weight: 80, goal: "mass", level: "amateur" };
const bench = { name: "Жим штанги лёжа", muscle: "Грудь", equipment: "Штанга" };

describe("диапазоны повторений", () => {
  it("базовые — диапазон цели, изолирующие — на 2 выше для массы", () => {
    expect(erng(bench, p, DEFAULT_CFG)).toEqual([8, 12]);
    expect(erng({ name: "Сгибание рук с гантелями" }, p, DEFAULT_CFG)).toEqual([10, 14]);
  });
  it("isCompound по названию (зависимость от русских названий — см. DATA_MODEL, решение D2)", () => {
    expect(isCompound("Тяга верхнего блока")).toBe(true);
    expect(isCompound("Планка")).toBe(false);
  });
});

describe("startKg", () => {
  it("жим штанги для любителя 80 кг", () => expect(startKg(bench, p, DEFAULT_CFG)).toBe(42.5));
  it("вес тела — без отягощения", () => expect(startKg({ name: "Отжимания", muscle: "", equipment: "" }, p, DEFAULT_CFG)).toBe(0));
  it("новичок 55+ получает меньший вес", () => {
    const e = { name: "Приседания со штангой", muscle: "Ноги", equipment: "Штанга" };
    expect(startKg(e, { ...p, level: "beginner", age: 55 }, DEFAULT_CFG)).toBe(32.5);
    expect(startKg(e, { ...p, level: "beginner", age: 55 }, DEFAULT_CFG)).toBeLessThan(startKg(e, p, DEFAULT_CFG));
  });
  it("не меньше шага веса", () => expect(startKg(bench, { ...p, weight: 20 }, DEFAULT_CFG)).toBeGreaterThanOrEqual(DEFAULT_CFG.step));
});

describe("suggest (двойная прогрессия)", () => {
  it("все подходы дошли до верха диапазона → прибавка шага, повторы с нижней границы", () => {
    expect(suggest(bench, 0, [{ kg: "60", reps: "12" }, { kg: "60", reps: "12" }], p, DEFAULT_CFG)).toMatchObject({ kg: 62.5, reps: 8 });
  });
  it("иначе вес держится, повторы добираются", () => {
    expect(suggest(bench, 1, [{ kg: "60", reps: "9" }, { kg: "60", reps: "10" }], p, DEFAULT_CFG)).toMatchObject({ kg: 60, reps: 10 });
  });
  it("без истории и профиля — вес 0, середина диапазона", () => {
    expect(suggest(bench, 0, undefined, null, DEFAULT_CFG)).toMatchObject({ kg: 0, reps: 10 });
  });
  it("без истории, с профилем — стартовый вес по профилю", () => {
    expect(suggest(bench, 0, undefined, p, DEFAULT_CFG).kg).toBe(42.5);
  });
});
