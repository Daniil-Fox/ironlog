import { afterEach, describe, expect, it, vi } from "vitest";
import { api, ApiError } from "@/shared/api/client";
import { sendWorkout } from "@/entities/workout";
import { loadLocal, saveLocal } from "@/entities/workout";

const respond = (status: number, body: unknown) => vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));
afterEach(() => vi.unstubAllGlobals());

describe("API-клиент", () => {
  it("возвращает data из конверта", async () => { respond(200, { data: { a: 1 } }); expect(await api.get("/x")).toEqual({ a: 1 }); });
  it("ошибка сервера → ApiError с кодом и статусом", async () => {
    respond(400, { error: { code: "VALIDATION_ERROR", message: "Некорректные данные", details: [1] } });
    await expect(api.post("/x", {})).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR", details: [1] });
  });
  it("нет сети → ApiError NETWORK_ERROR", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("fetch failed"); }));
    const e = (await api.get("/x").catch(x => x)) as ApiError;
    expect(e).toBeInstanceOf(ApiError); expect(e.code).toBe("NETWORK_ERROR");
  });
});

describe("sendWorkout: что повторять, а что нет", () => {
  const cases: [number, boolean][] = [[200, true], [400, true], [413, true], [401, false], [429, false], [500, false], [503, false]];
  for (const [status, expected] of cases)
    it(`HTTP ${status} → ${expected ? "готово/не повторять" : "повторить позже"}`, async () => {
      vi.spyOn(console, "warn").mockImplementation(() => {});
      respond(status, status === 200 ? { data: { saved: true } } : { error: { code: "X", message: "x" } });
      expect(await sendWorkout({})).toBe(expected);
    });
  it("обрыв сети → повторить позже", async () => { vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("x"); })); expect(await sendWorkout({})).toBe(false); });
});

describe("локальная история гостя", () => {
  const mem = () => { const m = new Map<string, string>(); vi.stubGlobal("localStorage", { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }); };
  const wk = (key: string, at: string) => ({ sessionKey: key, title: "T", programSlug: "p", startedAt: at, finishedAt: at, note: "", exercises: [{ name: "Жим", exerciseOrder: 0, note: "", sets: [{ setType: "working", weight: 50, reps: 8, completed: true, order: 0 }] }] });
  it("сохраняет, сортирует по дате (новые первыми) и не дублирует по ключу", () => {
    mem();
    saveLocal(wk("a", "2026-06-01T10:00:00.000Z")); saveLocal(wk("b", "2026-06-03T10:00:00.000Z")); saveLocal(wk("a", "2026-06-01T10:00:00.000Z"));
    expect(loadLocal().map(w => w.sessionKey)).toEqual(["b", "a"]);
  });
  it("формат совпадает с серверным: подходы с названием, весом, повторами", () => {
    mem(); saveLocal(wk("a", "2026-06-01T10:00:00.000Z"));
    expect(loadLocal()[0].sets[0]).toMatchObject({ exerciseName: "Жим", weight: 50, reps: 8, completed: true, setType: "working" });
  });
  it("повреждённое хранилище не ломает приложение", () => {
    mem(); localStorage.setItem("iron-log-history", "{не json"); expect(loadLocal()).toEqual([]);
  });
});
