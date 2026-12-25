#!/usr/bin/env node
/**
 * Run ESLint for apps/web with a Node module path that includes the workspace
 * node_modules directory. In this npm workspace Next.js can be nested inside
 * apps/web/node_modules while eslint-config-next is hoisted to the root, so the
 * parser require needs both roots on NODE_PATH.
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const webDir = resolve(root, "apps/web");
const moduleRoots = [resolve(root, "node_modules"), resolve(webDir, "node_modules")].filter(
  (dir) => existsSync(dir),
);
const eslintBin = resolve(root, "node_modules/eslint/bin/eslint.js");
if (!existsSync(eslintBin)) {
  console.error("ESLint is not installed. Run npm install first.");
  process.exit(1);
}
const result = spawnSync(process.execPath, [eslintBin, "."], {
  cwd: webDir,
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_PATH: [...moduleRoots, process.env.NODE_PATH ?? ""].filter(Boolean).join(":"),
  },
});
process.exit(result.status ?? 1);
