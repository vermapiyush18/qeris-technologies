#!/usr/bin/env node
/**
 * Starts the Worker for Playwright E2E runs against a clean, isolated local
 * D1 + R2 persistence directory. Never touches the default development state.
 */
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const workerDir = path.join(root, "apps", "worker");
const stateDir = path.join(root, ".wrangler", "e2e-state");
const wranglerBin = path.join(root, "node_modules", "wrangler", "bin", "wrangler.js");
const env = {
  ...process.env,
  CLOUDFLARE_TELEMETRY_DISABLED: "1",
  WRANGLER_SEND_METRICS: "false",
  NEXT_TELEMETRY_DISABLED: "1",
};

rmSync(stateDir, { recursive: true, force: true });
mkdirSync(stateDir, { recursive: true });

function runSync(args) {
  const result = spawnSync(process.execPath, [wranglerBin, ...args], {
    cwd: workerDir,
    env,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    process.stderr.write(result.stdout ?? "");
    process.stderr.write(result.stderr ?? "");
    process.exit(result.status ?? 1);
  }
}

runSync([
  "d1",
  "migrations",
  "apply",
  "company-db",
  "--local",
  "--persist-to",
  stateDir,
  "--force",
]);
runSync([
  "d1",
  "execute",
  "company-db",
  "--local",
  "--persist-to",
  stateDir,
  "--file=seed/dev_seed.sql",
]);

const child = spawn(
  process.execPath,
  [
    wranglerBin,
    "dev",
    "--port",
    "8787",
    "--persist-to",
    stateDir,
    "--show-interactive-dev-session=false",
  ],
  { cwd: workerDir, env, stdio: "inherit", detached: process.platform !== "win32" },
);

function stopChild(signal = "SIGTERM") {
  if (child.exitCode !== null || child.signalCode !== null) return;
  try {
    if (process.platform !== "win32" && child.pid) {
      process.kill(-child.pid, signal);
    } else {
      child.kill(signal);
    }
  } catch {
    // The process group may already have exited.
  }
}

process.on("SIGINT", () => stopChild("SIGINT"));
process.on("SIGTERM", () => stopChild("SIGTERM"));
process.on("exit", () => stopChild("SIGTERM"));
child.on("exit", (code, signal) => {
  process.exit(code ?? (signal ? 1 : 0));
});
