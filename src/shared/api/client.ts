// Единый клиент к собственному API. Сервер всегда отвечает конвертом { data, meta } или { error: { code, message, details } }.
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) { super(message); this.name = "ApiError"; }
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { method, headers: body === undefined ? undefined : { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Нет связи с сервером");
  }
  let json: any = null;
  try { json = await res.json(); } catch { /* пустой или не JSON */ }
  if (!res.ok) throw new ApiError(res.status, json?.error?.code ?? "HTTP_ERROR", json?.error?.message ?? `Ошибка ${res.status}`, json?.error?.details);
  return (json?.data ?? null) as T;
}

export const api = {
  get: <T>(url: string) => request<T>("GET", url),
  post: <T = unknown>(url: string, body?: unknown) => request<T>("POST", url, body),
  put: <T = unknown>(url: string, body?: unknown) => request<T>("PUT", url, body),
};
