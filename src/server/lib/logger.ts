// Структурированный лог (одна JSON-строка на событие). Секреты и токены в логи не попадают.
const SECRET = /token|secret|password|cookie|authorization|session/i;
const clean = (v: unknown, depth = 0): unknown => {
  if (v instanceof Error) return { name: v.name, message: v.message, stack: process.env.NODE_ENV === "production" ? undefined : v.stack };
  if (v && typeof v === "object" && depth < 4) return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, SECRET.test(k) ? "[redacted]" : clean(x, depth + 1)]));
  return v;
};
const emit = (level: "info" | "warn" | "error", event: string, fields?: Record<string, unknown>) => {
  const line = JSON.stringify({ t: new Date().toISOString(), level, event, ...(clean(fields) as object) });
  (level === "error" ? console.error : level === "warn" ? console.warn : console.log)(line);
};
export const log = {
  info: (event: string, fields?: Record<string, unknown>) => emit("info", event, fields),
  warn: (event: string, fields?: Record<string, unknown>) => emit("warn", event, fields),
  error: (event: string, fields?: Record<string, unknown>) => emit("error", event, fields),
};
