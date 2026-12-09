import { handle, ok, readJson } from "@/server/lib/http";
import { log } from "@/server/lib/logger";
import { sessionUserId } from "@/server/auth/session";
import { requireUser } from "@/server/policies/auth";
import { nutritionUpdate } from "@/server/validators/nutrition";
import { userService } from "@/server/services/user.service";

export const GET = handle("nutrition.get", async () => {
  try {
    const id = await sessionUserId();
    return ok({ nutrition: id ? await userService.nutrition(id) : null });
  } catch (error) {
    log.warn("nutrition.get.fallback", { error });
    return ok({ nutrition: null });
  }
});

export const PUT = handle("nutrition.put", async req => {
  const user = await requireUser();
  const { nutrition } = nutritionUpdate.parse(await readJson(req, 3_000_000));
  if (nutrition) await userService.saveNutrition(user.id, nutrition);
  return ok({ saved: true });
});
