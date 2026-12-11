import { describe, expect, it } from "vitest";
import { dayXp, lvlOf, need, nutriXp, T, workoutXp } from "@/entities/progress";
import { mergeCfg } from "@/entities/program";
import { DEFAULT_CFG } from "@/entities/user";

describe("уровни и опыт", () => {
  it("порог уровня растёт на 500 за уровень", () => {
    expect(need(1)).toBe(3000);
    expect([T(1), T(2), T(3)]).toEqual([0, 3000, 6500]);
  });
  it("lvlOf: границы и потолок 10 уровня", () => {
    expect([lvlOf(0), lvlOf(2999), lvlOf(3000), lvlOf(1e9)]).toEqual([
      1, 1, 2, 10,
    ]);
  });
  it("workoutXp: подход +2, упражнение +10, бонус 50/35/20", () => {
    expect(workoutXp(10, 3, 10)).toBe(100); // все подходы
    expect(workoutXp(8, 2, 10)).toBe(71); // от 80%
    expect(workoutXp(5, 1, 10)).toBe(40); // меньше 80%
  });
  it("dayXp: до 5 записей по +4 и +15 за попадание в ±15% цели", () => {
    expect(dayXp(6, 2000, 2000)).toBe(35);
    expect(dayXp(2, 2000, 2000)).toBe(8); // меньше 3 записей — бонуса нет
    expect(dayXp(3, 1000, 2000)).toBe(12); // мимо цели
    expect(dayXp(3, 2000, null)).toBe(12); // цели нет
  });
  it("nutriXp: будущие дни опыта не дают", () => {
    const diary = {
      "2026-01-01": [
        { k: 100, g: 600 },
        { k: 100, g: 600 },
        { k: 100, g: 600 },
      ],
      "2099-01-01": [{ k: 1, g: 1 }],
    };
    expect(nutriXp(diary, "2026-06-01", () => 1800)).toBe(27);
  });
  it("mergeCfg: сдвиги по цели и номеру блока", () => {
    expect(mergeCfg(DEFAULT_CFG, "strength", 2)).toMatchObject({
      sets: 5,
      rest: 150,
      reps: { strength: [4, 6] },
    });
    expect(mergeCfg(DEFAULT_CFG, "fatloss", 5)).toMatchObject({
      sets: 5,
      rest: 90,
      reps: { fatloss: [13, 18] },
    });
    expect(mergeCfg(DEFAULT_CFG, "mass", 0)).toMatchObject({
      sets: 3,
      rest: 120,
    }); // блок 0 — без сдвига
  });
  it("mergeCfg не мутирует исходные настройки", () => {
    const before = JSON.stringify(DEFAULT_CFG);
    mergeCfg(DEFAULT_CFG, "strength", 3);
    expect(JSON.stringify(DEFAULT_CFG)).toBe(before);
  });
});

// comment for commit
