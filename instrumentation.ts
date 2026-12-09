// Проверка конфигурации при старте сервера: в production приложение не запускается со слабым или отсутствующим AUTH_SECRET.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production") {
    const { authSecret } = await import("./lib/auth");
    authSecret();
  }
}
