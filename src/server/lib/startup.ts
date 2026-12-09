import { authSecret } from "../auth/session";
import { log } from "./logger";

// Проверка конфигурации при старте production-сервера. Ошибка конфигурации — не повод работать «в полсилы»: процесс завершается.
export function assertProductionConfig() {
  try {
    authSecret();
  } catch (error) {
    log.error("startup.config_invalid", { error });
    console.error(`\n[IRON LOG] ${(error as Error).message}\n`);
    process.exit(1);
  }
}
