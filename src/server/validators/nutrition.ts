import { z } from "zod";

const n = (max: number) => z.number().finite().min(0).max(max);
const s = (max: number) => z.string().max(max);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const st = z.enum(["dry", "raw", "asis"]);

const food = z.object({ id: s(240), name: s(200), brand: s(120).nullish(), cat: s(80), kcal: n(2000), p: n(1000), f: n(1000), c: n(1000), st, y: n(10).nullish(), u: z.tuple([s(60), n(100000)]).nullish(), v: z.literal(1).nullish(), own: z.boolean().nullish() }).passthrough();
const entry = z.object({ id: s(120), meal: z.number().int().min(0).max(20), name: s(200), brand: s(120).nullish(), st: st.nullish(), fid: s(240).nullish(), g: n(100000), cg: n(100000).nullish(), k: n(2000), p: n(1000), f: n(1000), c: n(1000) }).passthrough();
const body = z.object({ w: n(500).nullish(), fat: n(100).nullish(), waist: n(400).nullish(), chest: n(400).nullish(), hips: n(400).nullish(), arm: n(200).nullish(), thigh: n(300).nullish() }).passthrough();

// Дневник питания пользователя (снимки КБЖУ хранятся в записях). Лимиты защищают от раздувания записи в БД.
export const nutritionSchema = z.object({
  foods: z.array(food).max(3000),
  diary: z.record(day, z.array(entry).max(300)).refine(d => Object.keys(d).length <= 5000, "Слишком много дней"),
  recent: z.array(s(240)).max(300),
  body: z.record(day, body).refine(d => Object.keys(d).length <= 5000, "Слишком много замеров"),
  favs: z.array(s(200)).max(2000),
});
export const nutritionUpdate = z.object({ nutrition: nutritionSchema.nullish() });
export type Nutrition = z.infer<typeof nutritionSchema>;
