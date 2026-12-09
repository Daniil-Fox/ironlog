import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { log } from "./logger";

// Единый формат ответов: { data, meta? } или { error: { code, message, details? } }
export class AppError extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly details?: unknown) { super(message); this.name = "AppError"; }
}
export const Errors = {
  unauthorized: () => new AppError(401, "UNAUTHORIZED", "Нужен вход"),
  forbidden: () => new AppError(403, "FORBIDDEN", "Недостаточно прав"),
  notFound: () => new AppError(404, "NOT_FOUND", "Не найдено"),
  validation: (details?: unknown) => new AppError(400, "VALIDATION_ERROR", "Некорректные данные", details),
  tooLarge: () => new AppError(413, "PAYLOAD_TOO_LARGE", "Слишком большой запрос"),
};

export const ok = <T>(data: T, meta?: Record<string, unknown>, status = 200) => NextResponse.json(meta ? { data, meta } : { data }, { status });
const fail = (e: AppError) => NextResponse.json({ error: { code: e.code, message: e.message, ...(e.details === undefined ? {} : { details: e.details }) } }, { status: e.status });

// Читает JSON с ограничением размера (проверяется и заголовок, и фактическая длина)
export async function readJson(req: NextRequest, maxBytes: number): Promise<unknown> {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > maxBytes) throw Errors.tooLarge();
  const raw = await req.text();
  if (raw.length > maxBytes) throw Errors.tooLarge();
  try { return JSON.parse(raw); } catch { throw Errors.validation([{ path: [], message: "Невалидный JSON" }]); }
}

export const issues = (e: ZodError) => e.issues.map(i => ({ path: i.path, message: i.message }));

// Обёртка route handler: ловит AppError/ZodError, остальное логирует и отдаёт клиенту без внутренних деталей
export const handle = (name: string, fn: (req: NextRequest) => Promise<Response>) => async (req: NextRequest) => {
  try { return await fn(req); }
  catch (e) {
    if (e instanceof AppError) return fail(e);
    if (e instanceof ZodError) return fail(Errors.validation(issues(e)));
    log.error("api.unhandled", { route: name, error: e });
    return fail(new AppError(500, "INTERNAL_ERROR", "Внутренняя ошибка сервера"));
  }
};
