/// <reference types="@cloudflare/vitest-plugin/types" />
import type { Env as WorkerEnv } from "../src/env.js";

declare global {
  namespace Cloudflare {
    interface Env extends WorkerEnv {
      TEST_MIGRATIONS: Parameters<
        typeof import("cloudflare:test").applyD1Migrations
      >[1];
    }
  }
}

export {};
