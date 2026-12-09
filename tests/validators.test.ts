import { describe, expect, it } from "vitest";
import { DEFAULT_CFG, DEFAULT_PROFILE } from "@/entities/user";
import { mergeCfg } from "@/entities/program";
import { FOODS, DISHES, portion } from "@/entities/food";
import { workoutInput } from "@/server/validators/workout";
import { meUpdate } from "@/server/validators/user";
import { nutritionSchema, nutritionUpdate } from "@/server/validators/nutrition";

// Клиентский payload ровно в том виде, в каком его собирает приложение при завершении тренировки
const payload = (over: object = {}) => ({
  sessionKey: "s-3f2c9d1e", title: "Грудь и трицепс", programSlug: "p-1", startedAt: "2026-06-02T10:00:00.000Z", finishedAt: "2026-06-02T11:00:00.000Z", note: "",
  exercises: [{ name: "Жим штанги лёжа", exerciseOrder: 0, note: "", sets: [{ setType: "working", weight: 60, reps: 10, completed: true, order: 0 }] }], ...over,
});

describe("валидатор тренировки", () => {
  it("принимает payload клиента", () => expect(workoutInput.safeParse(payload()).success).toBe(true));
  it("отклоняет отрицательный/огромный вес, лишние упражнения, битые даты, пустое название", () => {
    const bad = (o: object) => workoutInput.safeParse(payload(o)).success;
    expect(bad({ exercises: [{ name: "x", sets: [{ weight: -1, reps: 5 }] }] })).toBe(false);
    expect(bad({ exercises: [{ name: "x", sets: [{ weight: 99999, reps: 5 }] }] })).toBe(false);
    expect(bad({ exercises: Array.from({ length: 101 }, () => ({ name: "x", sets: [] })) })).toBe(false);
    expect(bad({ startedAt: "не дата" })).toBe(false);
    expect(bad({ title: "" })).toBe(false);
    expect(bad({ sessionKey: "k".repeat(121) })).toBe(false);
  });
  it("userId из тела игнорируется (схема его не содержит)", () => {
    const r = workoutInput.parse(payload({ userId: "чужой" }));
    expect("userId" in r).toBe(false);
  });
});

describe("валидатор профиля и настроек: данные самого приложения проходят", () => {
  it("значения по умолчанию", () => expect(meUpdate.safeParse({ profile: DEFAULT_PROFILE, settings: DEFAULT_CFG }).success).toBe(true));
  it("без профиля (null) и без настроек", () => expect(meUpdate.safeParse({ profile: null, settings: DEFAULT_CFG }).success && meUpdate.safeParse({}).success).toBe(true));
  it("настройки после перестройки курса для всех целей и блоков", () => {
    for (const goal of ["strength", "mass", "endurance", "fatloss"] as const)
      for (let b = 0; b < 8; b++) expect(meUpdate.safeParse({ settings: mergeCfg(DEFAULT_CFG, goal, b) }).success, `${goal}/${b}`).toBe(true);
  });
  it("неизвестные поля настроек сохраняются (совместимость вперёд)", () => {
    expect((meUpdate.parse({ settings: { ...DEFAULT_CFG, future: 1 } }).settings as any).future).toBe(1);
  });
  it("отклоняет нереальные значения", () => {
    expect(meUpdate.safeParse({ profile: { ...DEFAULT_PROFILE, age: 3 } }).success).toBe(false);
    expect(meUpdate.safeParse({ profile: { ...DEFAULT_PROFILE, sex: "x" } }).success).toBe(false);
    expect(meUpdate.safeParse({ settings: { ...DEFAULT_CFG, sets: 500 } }).success).toBe(false);
    expect(meUpdate.safeParse({ settings: { ...DEFAULT_CFG, game: { base: -5 } } }).success).toBe(false);
  });
});

describe("валидатор дневника питания", () => {
  const entry = (f: (typeof FOODS)[number]) => ({ id: "e1", meal: 0, name: f.name, brand: f.brand, st: f.st, fid: f.id, g: 150, cg: f.y ? 150 * f.y : undefined, k: f.kcal, p: f.p, f: f.f, c: f.c });
  it("пустое состояние", () => expect(nutritionSchema.safeParse({ foods: [], diary: {}, recent: [], body: {}, favs: [] }).success).toBe(true));
  it("весь встроенный каталог (203 продукта) проходит как свои продукты", () => {
    expect(nutritionSchema.safeParse({ foods: FOODS.map(f => ({ ...f, own: true })), diary: {}, recent: [], body: {}, favs: [] }).success).toBe(true);
  });
  it("записи дневника и замеры в формате приложения", () => {
    const d = { foods: [], diary: { "2026-06-02": FOODS.slice(0, 20).map(entry) }, recent: FOODS.slice(0, 5).map(f => f.id), body: { "2026-06-02": { w: 80.5, waist: 82 } }, favs: ["Жим штанги лёжа"] };
    expect(nutritionUpdate.safeParse({ nutrition: d }).success).toBe(true);
  });
  it("порция блюда из меню укладывается в ограничения", () => {
    const p = portion(DISHES[0], 600);
    expect(nutritionSchema.safeParse({ foods: [], diary: { "2026-06-02": [{ id: "x", meal: 1, name: DISHES[0].name, g: p.g, k: DISHES[0].kcal, p: DISHES[0].p, f: DISHES[0].f, c: DISHES[0].c }] }, recent: [], body: {}, favs: [] }).success).toBe(true);
  });
  it("отклоняет неверный ключ даты и отрицательные значения", () => {
    expect(nutritionSchema.safeParse({ foods: [], diary: { "вчера": [] }, recent: [], body: {}, favs: [] }).success).toBe(false);
    expect(nutritionSchema.safeParse({ foods: [], diary: { "2026-06-02": [{ id: "x", meal: 0, name: "n", g: -5, k: 1, p: 1, f: 1, c: 1 }] }, recent: [], body: {}, favs: [] }).success).toBe(false);
  });
});
