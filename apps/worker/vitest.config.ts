import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { TEST_JWKS } from "./test/fixtures/test-jwks.js";

const workerRoot = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: workerRoot,
  plugins: [
    cloudflareTest(async () => {
      const migrations = await readD1Migrations(resolve(workerRoot, "migrations"));
      return {
        main: resolve(workerRoot, "src/index.ts"),
        wrangler: { configPath: resolve(workerRoot, "wrangler.jsonc") },
        miniflare: {
          bindings: {
            ENVIRONMENT: "test",
            FIREBASE_PROJECT_ID: "demo-test-project",
            FIREBASE_JWKS_JSON: JSON.stringify(TEST_JWKS),
            WEB_ORIGINS: "http://localhost:3000,https://preview.example.test",
            R2_PUBLIC_BASE_URL: "",
            EMAIL_FROM: "",
            ADMIN_NOTIFICATION_EMAIL: "",
            RATE_LIMIT_SALT: "test-only-rate-limit-salt",
            RESEND_API_KEY: "",
            TURNSTILE_SECRET_KEY: "",
            TEST_MIGRATIONS: migrations,
          },
        },
      };
    }),
  ],
  test: {
    include: ["test/**/*.test.ts"],
    setupFiles: ["./test/setup.ts"],
    testTimeout: 20000,
  },
});
