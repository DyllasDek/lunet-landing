import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Made by src/cvetok/sobrat.mjs.
    "public/cvetok/**",
  ]),
  {
    // Parts of one function, joined by src/cvetok/sobrat.mjs: what one part declares, another uses.
    files: ["src/cvetok/chasti/**"],
    rules: { "@typescript-eslint/no-unused-vars": "off", "@typescript-eslint/no-unused-expressions": "off" },
  },
]);

export default eslintConfig;
