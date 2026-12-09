import { api, ApiError } from "@/shared/api/client";
import type { WLog } from "../model/types";

// true — сохранено либо окончательно отклонено сервером (повторять бессмысленно); false — повторить позже (нет связи, 5xx, нужен вход)
export const sendWorkout = (payload: unknown): Promise<boolean> =>
  api.post("/api/workouts", payload).then(
    () => true,
    (e: unknown) => {
      if (e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 401 && e.status !== 429) { console.warn("Тренировка отклонена сервером", e.code); return true; }
      return false;
    });
export const fetchWorkouts = (): Promise<WLog[]> => api.get<WLog[]>("/api/workouts");
