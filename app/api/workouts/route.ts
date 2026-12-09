import { handle, ok, readJson } from "@/server/lib/http";
import { requireUser } from "@/server/policies/auth";
import { workoutInput } from "@/server/validators/workout";
import { workoutService } from "@/server/services/workout.service";

export const GET = handle("workouts.list", async () => {
  const user = await requireUser();
  const items = await workoutService.list(user.id);
  return ok(items, { count: items.length });
});

export const POST = handle("workouts.save", async req => {
  const user = await requireUser();
  const input = workoutInput.parse(await readJson(req, 1_000_000));
  const saved = await workoutService.save(user.id, input);
  return ok({ id: saved.id, saved: true });
});
