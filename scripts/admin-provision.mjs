#!/usr/bin/env node
/**
 * Provision the single owner account in D1.
 *
 * Usage:
 *   npm run admin:provision -- --uid <FIREBASE_UID> --email <EMAIL> [--name "Display Name"] [--local | --remote]
 *
 * The script:
 *  - refuses to run without a Firebase UID and email,
 *  - refuses to create a second owner (the DB also enforces one owner),
 *  - updates an existing normal user row to owner if their email/UID matches,
 *  - otherwise inserts the owner row with matching user profile,
 *  - executes allowlisted, single-quote-escaped SQL literals through the
 *    Wrangler D1 CLI with spawnSync (never a shell interpolation).
 */
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const workerDir = resolve(root, "apps/worker");

function parseArgs(argv) {
  const out = { remote: false, local: false, uid: "", email: "", name: "" };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--remote") out.remote = true;
    else if (arg === "--local") out.local = true;
    else if (arg === "--uid") out.uid = argv[++i] ?? "";
    else if (arg === "--email") out.email = argv[++i] ?? "";
    else if (arg === "--name") out.name = argv[++i] ?? "";
    else if (arg === "--help" || arg === "-h") out.help = true;
    else {
      console.error(`Unknown argument: ${arg}`);
      process.exit(2);
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  console.log(
    "Usage: npm run admin:provision -- --uid <FIREBASE_UID> --email <EMAIL> [--name \"Display Name\"] [--local | --remote]",
  );
  process.exit(0);
}

const uid = args.uid.trim();
const email = args.email.trim();
const displayName = args.name.trim() || email;
if (!uid || uid.length < 4) {
  console.error("Provide the Firebase UID with --uid.");
  process.exit(2);
}
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Provide a valid owner email with --email.");
  process.exit(2);
}
if (args.remote && args.local) {
  console.error("Choose either --local or --remote, not both.");
  process.exit(2);
}
if (!args.remote && !args.local) {
  console.error("Choose --local for local D1 or --remote for the deployed D1 database.");
  process.exit(2);
}
if (/['";\\]/.test(uid) || /['";\\]/.test(email) || /['";\\]/.test(displayName)) {
  console.error("Arguments must not contain quotes, semicolons or backslashes.");
  process.exit(2);
}

const sqlString = (value) => `'${value.replaceAll("'", "''")}'`;

function runWrangler(sql) {
  const wrangler = spawnSync(
    process.platform === "win32" ? "npx.cmd" : "npx",
    [
      "wrangler",
      "d1",
      "execute",
      "company-db",
      args.remote ? "--remote" : "--local",
      "--json",
      "--command",
      sql,
    ],
    { cwd: workerDir, encoding: "utf8" },
  );
  if (wrangler.status !== 0) {
    return { ok: false, error: (wrangler.stderr || wrangler.stdout || "Wrangler failed").trim() };
  }
  const stdout = wrangler.stdout.trim();
  // Wrangler prints a JSON array of results; parse tolerantly if extra lines appear.
  const start = stdout.indexOf("[");
  const end = stdout.lastIndexOf("]");
  if (start === -1 || end === -1) return { ok: false, error: `Unexpected Wrangler output: ${stdout.slice(0, 300)}` };
  try {
    return { ok: true, results: JSON.parse(stdout.slice(start, end + 1)) };
  } catch (error) {
    return { ok: false, error: `Could not parse Wrangler output: ${String(error)}` };
  }
}

function rowsFrom(result) {
  if (!result.ok) return null;
  const first = Array.isArray(result.results) ? result.results[0] : null;
  return Array.isArray(first?.results) ? first.results : [];
}

const ownerCheck = runWrangler("SELECT id, firebase_uid, email FROM users WHERE role = 'owner' LIMIT 1");
const ownerRows = rowsFrom(ownerCheck);
if (ownerRows === null) {
  console.error(`Could not read the users table.\n${ownerCheck.error}`);
  console.error("Have you applied migrations? Run `npm run db:migrate:local` (or :remote) first.");
  process.exit(1);
}
const existingOwner = ownerRows[0];
if (existingOwner) {
  if (existingOwner.firebase_uid === uid && existingOwner.email === email) {
    console.log(`Owner already provisioned: ${email} (${uid}). No changes made.`);
    process.exit(0);
  }
  console.error(
    `An owner already exists (${existingOwner.email}). This script refuses to create a second owner.`,
  );
  process.exit(1);
}

const now = new Date().toISOString();
const byUid = rowsFrom(
  runWrangler(`SELECT id, email, role FROM users WHERE firebase_uid = ${sqlString(uid)} LIMIT 1`),
);
const byEmail = rowsFrom(
  runWrangler(`SELECT id, firebase_uid, email, role FROM users WHERE lower(email) = lower(${sqlString(email)}) LIMIT 1`),
);
const existing = byUid?.[0] ?? byEmail?.[0] ?? null;

if (existing && existing.role === "owner") {
  console.log("That account is already the owner.");
  process.exit(0);
}

if (existing) {
  const updateSql =
    `UPDATE users SET role = 'owner', firebase_uid = ${sqlString(uid)}, email = ${sqlString(email)}, updated_at = ${sqlString(now)} WHERE id = ${sqlString(existing.id)}; ` +
    `INSERT OR IGNORE INTO user_profiles (user_id, display_name, bio, country, created_at, updated_at) VALUES (${sqlString(existing.id)}, ${sqlString(displayName)}, '', '', ${sqlString(now)}, ${sqlString(now)});`;
  const result = runWrangler(updateSql);
  if (!result.ok) {
    console.error(`Provisioning failed.\n${result.error}`);
    process.exit(1);
  }
  console.log(`Promoted existing user ${existing.email} to owner.`);
  process.exit(0);
}

const id = `usr_owner_${uid.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48)}`;
const insertSql =
  `INSERT INTO users (id, firebase_uid, email, role, status, created_at, updated_at, last_sign_in_at) ` +
  `VALUES (${sqlString(id)}, ${sqlString(uid)}, ${sqlString(email)}, 'owner', 'active', ${sqlString(now)}, ${sqlString(now)}, NULL); ` +
  `INSERT OR IGNORE INTO user_profiles (user_id, display_name, bio, country, created_at, updated_at) ` +
  `VALUES (${sqlString(id)}, ${sqlString(displayName)}, '', '', ${sqlString(now)}, ${sqlString(now)});`;
const result = runWrangler(insertSql);
if (!result.ok) {
  console.error(`Provisioning failed.\n${result.error}`);
  process.exit(1);
}
console.log(`Created owner ${email} (${uid}) in ${args.remote ? "remote" : "local"} D1.`);
