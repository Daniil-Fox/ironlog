import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { z } from "zod";
import { AppError, Errors, handle, ok, readJson } from "@/server/lib/http";

const req = (body: string, headers: Record<string, string> = {}) => new NextRequest("http://localhost/api/x", { method: "POST", body, headers });

describe("единый формат ответов", () => {
  it("ok: data и опциональный meta", async () => {
    expect(await ok({ a: 1 }).json()).toEqual({ data: { a: 1 } });
    expect(await ok([1], { count: 1 }).json()).toEqual({ data: [1], meta: { count: 1 } });
  });
  it("AppError → статус и { error: { code, message } }", async () => {
    const res = await handle("t", async () => { throw Errors.unauthorized(); })(req(""));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: { code: "UNAUTHORIZED", message: "Нужен вход" } });
  });
  it("ZodError → 400 VALIDATION_ERROR с перечнем полей", async () => {
    const res = await handle("t", async () => { z.object({ n: z.number() }).parse({ n: "x" }); return ok(1); })(req(""));
    const j = await res.json();
    expect(res.status).toBe(400);
    expect(j.error.code).toBe("VALIDATION_ERROR");
    expect(j.error.details[0].path).toEqual(["n"]);
  });
  it("неожиданная ошибка → 500 без внутренних деталей", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await handle("t", async () => { throw new Error("secret connection string postgres://u:p@h"); })(req(""));
    const text = await res.text();
    expect(res.status).toBe(500);
    expect(text).not.toContain("postgres://");
    expect(JSON.parse(text).error.code).toBe("INTERNAL_ERROR");
  });
  it("AppError с деталями", () => expect(new AppError(409, "CONFLICT", "x", [1]).details).toEqual([1]));
});

describe("readJson", () => {
  it("читает JSON", async () => expect(await readJson(req('{"a":1}'), 100)).toEqual({ a: 1 }));
  it("слишком большое тело → 413", async () => { await expect(readJson(req("x".repeat(200)), 100)).rejects.toMatchObject({ status: 413 }); });
  it("заявленный Content-Length сверх лимита → 413 до чтения", async () => {
    await expect(readJson(req("{}", { "content-length": "999999" }), 100)).rejects.toMatchObject({ status: 413 });
  });
  it("невалидный JSON → 400", async () => { await expect(readJson(req("{oops"), 100)).rejects.toMatchObject({ status: 400, code: "VALIDATION_ERROR" }); });
});
