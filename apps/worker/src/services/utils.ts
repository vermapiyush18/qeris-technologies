import type { Env } from "../env.js";

export function nowIso(): string {
  return new Date().toISOString();
}

export function newId(): string {
  return crypto.randomUUID();
}

export function parseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function toBool(value: unknown): boolean {
  return value === 1 || value === true || value === "1";
}

export function toInt(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : 0;
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

/**
 * Case-insensitive substring match without SQL LIKE.
 * D1 rejects LIKE/GLOB patterns longer than 50 characters, which turns long
 * search queries into SQLITE_ERROR. `instr(lower(column), lower(?))` has no
 * pattern-length limit and treats % and _ literally. Column names passed here
 * are static literals from route code, never user input.
 */
export function containsText(column: string): string {
  return `instr(lower(${column}), lower(?)) > 0`;
}

export function mediaUrl(
  id: string | null | undefined,
  objectKey: string | null | undefined,
  env: Env,
): string | null {
  if (!id) return null;
  const base = (env.R2_PUBLIC_BASE_URL ?? "").trim();
  if (base && objectKey) {
    const encodedKey = objectKey
      .split("/")
      .map((part) => encodeURIComponent(part))
      .join("/");
    return `${base.replace(/\/+$/, "")}/${encodedKey}`;
  }
  return `/api/v1/media/${encodeURIComponent(id)}/file`;
}

export function asyncJsonResponseDate(date = new Date()): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  return `${yyyy}${mm}${dd}`;
}
