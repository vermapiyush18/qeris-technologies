import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export const globalIgnores = {
  ignores: [
    "**/node_modules/**",
    "**/.next/**",
    "**/out/**",
    "**/dist/**",
    "**/coverage/**",
    "**/playwright-report/**",
    "**/test-results/**",
    "apps/worker/.wrangler/**",
    "apps/web/next-env.d.ts",
    ".agents/**",
    ".taste-skill/**",
  ],
};

export const webRules = {
  files: ["apps/web/**/*.{ts,tsx}"],
  rules: {
    "@typescript-eslint/no-unused-vars": [
      "warn",
      { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
    ],
    "@typescript-eslint/no-explicit-any": "error",
    "@next/next/no-img-element": "off",
    // Browser-initiation effects (theme, auth subscription, IntersectionObserver fallback)
    // legitimately set initial state on mount; this compiler hint is treated as a warning noise.
    "react-hooks/set-state-in-effect": "off",
  },
};

export default [globalIgnores, ...nextVitals, ...nextTs, webRules];
