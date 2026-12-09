import { currentUser } from "../auth/session";
import { Errors } from "../lib/http";

// Политика доступа: userId берётся только из подписанной сессии, никогда из тела запроса
export async function requireUser() {
  const user = await currentUser();
  if (!user) throw Errors.unauthorized();
  return user;
}
