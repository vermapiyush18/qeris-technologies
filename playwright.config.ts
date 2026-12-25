import { defineConfig } from "@playwright/test";

/**
 * Browser tests run against a clean local D1/R2 instance (isolated from the
 * development state) and the Next.js app. System Chrome is used because the
 * project ships without downloaded Playwright browser binaries.
 */
export default defineConfig({
  testDir: "./tests",
  outputDir: "test-results",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 90_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:3000",
    channel: "chrome",
    headless: true,
    viewport: { width: 1440, height: 900 },
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
  },
  webServer: [
    {
      command: "node scripts/dev-e2e-worker.mjs",
      url: "http://localhost:8787/api/v1/health",
      reuseExistingServer: !process.env.CI,
      timeout: 150_000,
    },
    {
      command: "npm run dev:web",
      url: "http://localhost:3000",
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
      env: {
        NEXT_TELEMETRY_DISABLED: "1",
      },
    },
  ],
});
