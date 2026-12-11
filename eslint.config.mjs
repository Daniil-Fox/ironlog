import tseslint from "typescript-eslint";
import { readdirSync } from "node:fs";

// Границы слоёв FSD: импорт только вниз (app → pages → widgets → features → entities → shared).
// Клиентский код не должен тянуть серверный (src/server, Prisma, next/headers).
const above = {
  shared: ["entities", "features", "widgets", "pages"],
  entities: ["features", "widgets", "pages"],
  features: ["widgets", "pages"],
  widgets: ["pages"],
  pages: [],
};
const serverOnly = [
  { group: ["@/server", "@/server/*"], message: "Серверный код нельзя импортировать в клиентские слои." },
  { group: ["@prisma/client", "next/headers"], message: "Prisma и next/headers — только в src/server." },
];
const layerRule = layer => ({
  files: [`src/${layer}/**/*.{ts,tsx}`],
  rules: {
    "no-restricted-imports": ["error", { patterns: [...above[layer].map(l => ({ group: [`@/${l}`, `@/${l}/*`], message: `Слой «${layer}» не может импортировать вышестоящий слой «${l}».` })), ...serverOnly] }],
  },
});

// Слайсы одного слоя не импортируют друг друга (виджеты, фичи, страницы). Entities пока связаны по типам/расчётам через публичные index.ts.
const sliceRules = ["widgets", "features", "pages"].flatMap(layer =>
  readdirSync(`src/${layer}`, { withFileTypes: true }).filter(d => d.isDirectory()).map(({ name }) => ({
    files: [`src/${layer}/${name}/**/*.{ts,tsx}`],
    rules: {
      "no-restricted-imports": ["error", { patterns: [
        ...above[layer].map(l => ({ group: [`@/${l}`, `@/${l}/*`], message: `Слой «${layer}» не может импортировать вышестоящий слой «${l}».` })),
        ...(layer === "pages" && name === "home" ? [] : readdirSync(`src/${layer}`, { withFileTypes: true }).filter(d => d.isDirectory() && d.name !== name).map(d => ({ group: [`@/${layer}/${d.name}`, `@/${layer}/${d.name}/*`], message: `Слайс «${layer}/${name}» не должен импортировать соседний слайс «${layer}/${d.name}» того же слоя.` }))),
        ...serverOnly,
      ] }],
    },
  })));

export default [
  { ignores: [".next/**", "node_modules/**", "prisma/**", "next-env.d.ts", "docs/**"] },
  { files: ["**/*.{ts,tsx,mjs}"], languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatureOptions: { jsx: true }, ecmaFeatures: { jsx: true } } } },
  ...Object.keys(above).map(layerRule),
  ...sliceRules,
  {
    files: ["src/server/**/*.ts"],
    rules: { "no-restricted-imports": ["error", { patterns: ["pages", "widgets", "features"].map(l => ({ group: [`@/${l}`, `@/${l}/*`], message: "Сервер не зависит от UI-слоёв." })) }] },
  },
];
