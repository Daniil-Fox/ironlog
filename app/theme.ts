export type Custom = { bg: string; card: string; tx: string; ac: string };
export type Theme = { preset: string; custom?: Custom };

export const PALETTES: Record<string, Custom & { name: string }> = {
  lime: { name: "Лайм", bg: "#0e0f0d", card: "#161815", tx: "#f2f4ef", ac: "#c7f36b" },
  ocean: { name: "Океан", bg: "#0b1117", card: "#121b24", tx: "#e8f1f8", ac: "#4cc9f0" },
  sunset: { name: "Закат", bg: "#130e0c", card: "#1d1512", tx: "#fbefe8", ac: "#ff8a4c" },
  violet: { name: "Фиолет", bg: "#100d16", card: "#19141f", tx: "#f1ecf8", ac: "#b794f6" },
  mono: { name: "Графит", bg: "#0c0c0c", card: "#161616", tx: "#f5f5f5", ac: "#ffffff" },
  daylight: { name: "Светлая", bg: "#f3f5f0", card: "#ffffff", tx: "#161815", ac: "#2b8a3e" },
  paper: { name: "Бумага", bg: "#f8f3ec", card: "#fffdf9", tx: "#2a2118", ac: "#d9480f" },
};

const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = (c: number[]) => "#" + c.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
export const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v * (1 - t) + y[i] * t)); };
export const lum = (h: string) => {
  const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const pal = (t: Theme): Custom => (t.preset === "custom" && t.custom ? t.custom : PALETTES[t.preset] ?? PALETTES.lime);

// Из четырёх базовых цветов выводятся остальные: вторая поверхность, линии, приглушённый текст, цвет текста на акценте
export function applyTheme(t: Theme) {
  const { bg, card, tx, ac } = pal(t), light = lum(bg) > 0.4, root = document.documentElement;
  const v: Record<string, string> = {
    "--bg": bg, "--s1": card, "--s2": mix(card, tx, 0.08), "--line": mix(card, tx, 0.16), "--tx": tx, "--mut": mix(tx, bg, 0.45),
    "--ac": ac, "--ink": lum(ac) > 0.35 ? "#10110f" : "#ffffff", "--red": light ? "#d6402f" : "#ef786d", "--amber": light ? "#b7791f" : "#f2b84b",
  };
  for (const k in v) root.style.setProperty(k, v[k]);
  root.style.colorScheme = light ? "light" : "dark";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg);
}
