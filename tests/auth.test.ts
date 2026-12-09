import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (store.value === undefined ? undefined : { value: store.value }) }) }));
vi.mock("@/server/lib/prisma", () => ({ prisma: {} }));

import { authSecret, sessionUserId, signSession } from "@/server/auth/session";

beforeEach(() => { store.value = undefined; });
afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); });

describe("AUTH_SECRET", () => {
  it("production: без секрета, с шаблоном или коротким — ошибка", () => {
    vi.stubEnv("NODE_ENV", "production");
    for (const s of ["", "replace-with-a-long-random-secret", "dev-secret-change-me", "short"]) {
      vi.stubEnv("AUTH_SECRET", s);
      expect(() => authSecret(), s).toThrow(/AUTH_SECRET/);
    }
  });
  it("production: длинный секрет принимается", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("AUTH_SECRET", "x".repeat(40));
    expect(authSecret()).toBe("x".repeat(40));
  });
  it("разработка: допускается локальный запасной секрет", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("AUTH_SECRET", "");
    expect(authSecret().length).toBeGreaterThanOrEqual(32);
  });
});

describe("подпись сессии", () => {
  beforeEach(() => { vi.stubEnv("NODE_ENV", "development"); vi.stubEnv("AUTH_SECRET", "s".repeat(40)); });
  it("корректная сессия возвращает userId", async () => { store.value = signSession("user-1"); expect(await sessionUserId()).toBe("user-1"); });
  it("подделанный userId отклоняется", async () => {
    const [, exp, sig] = signSession("user-1").split(".");
    store.value = `user-2.${exp}.${sig}`;
    expect(await sessionUserId()).toBeNull();
  });
  it("подпись другим секретом отклоняется", async () => {
    const forged = signSession("user-1");
    vi.stubEnv("AUTH_SECRET", "t".repeat(40));
    store.value = forged;
    expect(await sessionUserId()).toBeNull();
  });
  it("истёкшая сессия отклоняется", async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date("2026-01-01"));
    store.value = signSession("user-1");
    vi.setSystemTime(new Date("2026-03-01"));
    expect(await sessionUserId()).toBeNull();
  });
  it("мусор и отсутствие cookie → null", async () => {
    expect(await sessionUserId()).toBeNull();
    for (const v of ["", "abc", "a.b", "...."]) { store.value = v; expect(await sessionUserId(), v).toBeNull(); }
  });
});

describe("проверка конфигурации при старте production", () => {
  it("слабый секрет → процесс завершается с кодом 1", async () => {
    vi.stubEnv("NODE_ENV", "production"); vi.stubEnv("AUTH_SECRET", "short");
    const exit = vi.spyOn(process, "exit").mockImplementation((() => undefined) as never);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { assertProductionConfig } = await import("@/server/lib/startup");
    assertProductionConfig();
    expect(exit).toHaveBeenCalledWith(1);
    exit.mockRestore();
  });
  it("нормальный секрет → продолжаем", async () => {
    vi.stubEnv("NODE_ENV", "production"); vi.stubEnv("AUTH_SECRET", "z".repeat(48));
    const exit = vi.spyOn(process, "exit").mockImplementation((() => undefined) as never);
    const { assertProductionConfig } = await import("@/server/lib/startup");
    assertProductionConfig();
    expect(exit).not.toHaveBeenCalled();
    exit.mockRestore();
  });
});
