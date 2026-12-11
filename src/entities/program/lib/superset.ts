// Суперсет: ровно два соседних упражнения с одинаковым sg. Всё остальное считается обычными упражнениями.
type G = { sg?: string };

// Убирает «битые» связи (не пара, не соседи, три подряд): вызывается после любой правки списка
export function fixSg<T extends G>(xs: T[]): T[] {
  return xs.map((x, i) => {
    if (!x.sg) return x;
    const prev = xs[i - 1]?.sg === x.sg, next = xs[i + 1]?.sg === x.sg;
    const ok = prev !== next && !(prev && xs[i - 2]?.sg === x.sg) && !(next && xs[i + 2]?.sg === x.sg);
    return ok ? x : { ...x, sg: undefined };
  });
}
// CSS-классы для полоски слева: ss, ss-a (первое в паре), ss-b (второе)
export function ssClass(xs: G[], i: number): string {
  const g = xs[i]?.sg;
  if (!g) return "";
  const a = xs[i + 1]?.sg === g, b = xs[i - 1]?.sg === g;
  return a || b ? `ss${a ? " ss-a" : ""}${b ? " ss-b" : ""}` : "";
}
export const partnerIdx = (xs: G[], i: number) => { const g = xs[i]?.sg; return g ? xs.findIndex((x, k) => k !== i && x.sg === g) : -1; };
