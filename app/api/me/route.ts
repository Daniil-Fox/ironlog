import { handle, ok, readJson } from "@/server/lib/http";
import { log } from "@/server/lib/logger";
import { sessionUserId } from "@/server/auth/session";
import { requireUser } from "@/server/policies/auth";
import { meUpdate } from "@/server/validators/user";
import { userService } from "@/server/services/user.service";

export const GET = handle("me.get", async () => {
  try {
    return ok(await userService.me(await sessionUserId()));
  } catch (error) {
    // БД недоступна: приложение продолжает работать как гостевое
    log.warn("me.get.fallback", { error });
    return ok({ authOk: Boolean(process.env.YANDEX_CLIENT_ID && process.env.YANDEX_CLIENT_SECRET), user: null, profile: null, settings: null });
  }
});

export const PUT = handle("me.put", async req => {
  const user = await requireUser();
  await userService.saveMe(user.id, meUpdate.parse(await readJson(req, 200_000)));
  return ok({ saved: true });
});
