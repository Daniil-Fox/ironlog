import tseslint from "typescript-eslint";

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

export default [
  { ignores: [".next/**", "node_modules/**", "prisma/**", "next-env.d.ts", "docs/**"] },
  { files: ["**/*.{ts,tsx,mjs}"], languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatureOptions: { jsx: true }, ecmaFeatures: { jsx: true } } } },
  ...Object.keys(above).map(layerRule),
  {
    files: ["src/server/**/*.ts"],
    rules: { "no-restricted-imports": ["error", { patterns: ["pages", "widgets", "features"].map(l => ({ group: [`@/${l}`, `@/${l}/*`], message: "Сервер не зависит от UI-слоёв." })) }] },
  },
];
