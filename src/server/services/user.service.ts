import type { Prisma } from "@prisma/client";
import { userRepository } from "../repositories/user.repository";
import type { MeUpdate } from "../validators/user";
import type { Nutrition } from "../validators/nutrition";

const authConfigured = () => Boolean(process.env.YANDEX_CLIENT_ID && process.env.YANDEX_CLIENT_SECRET);

export const userService = {
  // Состояние для клиента: гость получает пустой ответ, вошедший — свой профиль и настройки
  async me(userId: string | null) {
    const u = userId ? await userRepository.findById(userId) : null;
    return { authOk: authConfigured(), user: u ? { name: u.name, image: u.image } : null, profile: u?.profile ?? null, settings: u?.settings ?? null };
  },
  async saveMe(userId: string, input: MeUpdate) {
    await userRepository.updateState(userId, { profile: (input.profile ?? undefined) as Prisma.InputJsonValue | undefined, settings: (input.settings ?? undefined) as Prisma.InputJsonValue | undefined });
  },
  async nutrition(userId: string) { return (await userRepository.findById(userId))?.nutrition ?? null; },
  async saveNutrition(userId: string, nutrition: Nutrition) { await userRepository.updateState(userId, { nutrition: nutrition as Prisma.InputJsonValue }); },
};
