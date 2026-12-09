import { describe, expect, it } from "vitest";
import { DISHES, portion, SLOTS, targets } from "@/entities/food";
import { DEFAULT_CFG, type Profile } from "@/entities/user";

const man: Profile = { sex: "m", age: 30, height: 180, weight: 80, goal: "mass", level: "amateur" };

describe("targets (Миффлин — Сан-Жеор)", () => {
  it("мужчина, масса, 4 тренировки, тренировочный день", () => {
    expect(targets(man, DEFAULT_CFG, 4, true)).toEqual({ bmr: 1780, act: 1.44, kcal: 2930, prot: 144, fat: 81, carb: 406, water: 3150 });
  });
  it("девушка 17 лет, «похудение»: без дефицита для несовершеннолетних", () => {
    expect(targets({ ...man, sex: "f", age: 17, goal: "fatloss" }, DEFAULT_CFG, 3, false)).toEqual({ bmr: 1679, act: 1.38, kcal: 2220, prot: 160, fat: 64, carb: 251, water: 2650 });
  });
  it("нижняя граница калорийности: 1500 для мужчин, 1200 для женщин", () => {
    const tiny = { ...man, weight: 40, height: 140, age: 60, goal: "fatloss" as const };
    expect(targets(tiny, DEFAULT_CFG, 0, false).kcal).toBeGreaterThanOrEqual(1440); // 1500 × 0.96, округление до 10
    expect(targets({ ...tiny, sex: "f" }, DEFAULT_CFG, 0, false).kcal).toBeGreaterThanOrEqual(1150);
  });
  it("тренировочный день калорийнее отдыха", () => {
    expect(targets(man, DEFAULT_CFG, 4, true).kcal).toBeGreaterThan(targets(man, DEFAULT_CFG, 4, false).kcal);
  });
});

describe("portion и SLOTS", () => {
  it("порция округляется до 10 г и пересчитывает КБЖУ", () => {
    expect(portion(DISHES[0], 600)).toEqual({ g: 570, kcal: 599, p: 22, f: 15, c: 97 });
  });
  it("потолок порции: перекус 400 г", () => {
    expect(portion(DISHES.find(d => d.id === "nuts")!, 5000).g).toBe(400);
  });
  it("доли приёмов пищи в сумме дают 1", () => {
    for (const k of [3, 4, 5]) expect(SLOTS[k].reduce((a, s) => a + s[2], 0)).toBeCloseTo(1, 5);
  });
  it("в каждом виде блюд есть варианты на все бюджеты", () => {
    for (const kind of ["bf", "main", "snack"] as const) for (const b of [1, 2, 3]) expect(DISHES.some(d => d.kind === kind && d.b === b)).toBe(true);
  });
});
