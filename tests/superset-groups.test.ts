import { describe, expect, it } from "vitest";
import { fixSg, partnerIdx, ssClass } from "@/features/manage-supersets";
import { SUBS, tagsOf } from "@/entities/exercise";
import { exerciseLibrary } from "@/entities/exercise";

describe("суперсеты", () => {
  it("fixSg оставляет только пары соседей", () => {
    const r = fixSg([{ sg: "a" }, { sg: "a" }, { sg: "b" }, {}, { sg: "c" }, { sg: "c" }, { sg: "c" }]);
    expect(r.map(x => x.sg)).toEqual(["a", "a", undefined, undefined, undefined, undefined, undefined]);
  });
  it("разнесённые не соседи — связь сбрасывается", () => {
    expect(fixSg([{ sg: "a" }, {}, { sg: "a" }]).map(x => x.sg)).toEqual([undefined, undefined, undefined]);
  });
  it("CSS-классы и партнёр", () => {
    const xs = [{ sg: "a" }, { sg: "a" }];
    expect([ssClass(xs, 0), ssClass(xs, 1)]).toEqual(["ss ss-a", "ss ss-b"]);
    expect(partnerIdx([{ sg: "a" }, {}, { sg: "a" }], 0)).toBe(2);
    expect(partnerIdx([{}, {}], 0)).toBe(-1);
  });
});

describe("подгруппы мышц", () => {
  it("упражнение может попадать в несколько подгрупп", () => {
    expect(tagsOf({ name: "Жим над головой", muscle: "Передняя дельта · Средняя дельта", category: "Плечи" })).toEqual(["Передняя дельта", "Средняя дельта"]);
    expect(tagsOf({ name: "Отжимания на брусьях", muscle: "Грудь", category: "Грудь" })).toEqual(["Низ груди"]);
  });
  it("каждое встроенное упражнение попадает хотя бы в одну подгруппу своей категории", () => {
    for (const i of exerciseLibrary) {
      const tags = tagsOf(i);
      expect(tags.length, i.name).toBeGreaterThan(0);
      for (const t of tags) expect(SUBS[i.category], `${i.name}: ${t}`).toContain(t);
    }
  });
});
