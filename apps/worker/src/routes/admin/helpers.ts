import type { Env } from "../../env.js";
import { ApiError, validationError } from "../../http/errors.js";

export type ValidatedSchema<T> = {
  safeParse(input: unknown):
    | { success: true; data: T }
    | {
        success: false;
        error: { issues: ReadonlyArray<{ path: ReadonlyArray<string | number>; message: string }> };
      };
};

export function parseInput<T>(schema: ValidatedSchema<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw validationError(result.error.issues);
  return result.data;
}

export async function assertSlugAvailable(
  env: Env,
  table: "projects" | "services" | "articles" | "project_categories" | "article_categories",
  slug: string,
  excludeId?: string,
): Promise<void> {
  const query = excludeId
    ? `SELECT id FROM ${table} WHERE slug = ? AND id != ? LIMIT 1`
    : `SELECT id FROM ${table} WHERE slug = ? LIMIT 1`;
  const row = excludeId
    ? await env.DB.prepare(query).bind(slug, excludeId).first<{ id: string }>()
    : await env.DB.prepare(query).bind(slug).first<{ id: string }>();
  if (row) {
    throw validationError([{ path: ["slug"], message: "This slug is already in use." }]);
  }
}

export async function assertCategoryNameAvailable(
  env: Env,
  table: "project_categories" | "article_categories",
  name: string,
  excludeId?: string,
): Promise<void> {
  const query = excludeId
    ? `SELECT id FROM ${table} WHERE lower(name) = lower(?) AND id != ? LIMIT 1`
    : `SELECT id FROM ${table} WHERE lower(name) = lower(?) LIMIT 1`;
  const row = excludeId
    ? await env.DB.prepare(query).bind(name, excludeId).first<{ id: string }>()
    : await env.DB.prepare(query).bind(name).first<{ id: string }>();
  if (row) {
    throw validationError([{ path: ["name"], message: "This category name is already in use." }]);
  }
}

export async function assertReferenceExists(
  env: Env,
  table: "project_categories" | "article_categories" | "services" | "media_assets" | "projects",
  id: string | null | undefined,
  field: string,
  label: string,
): Promise<void> {
  if (!id) return;
  const row = await env.DB.prepare(`SELECT id FROM ${table} WHERE id = ?`).bind(id).first<{ id: string }>();
  if (!row) {
    throw validationError([{ path: [field], message: `${label} was not found.` }]);
  }
}

export async function requireRow<T>(
  env: Env,
  sql: string,
  id: string,
  label: string,
): Promise<T> {
  const row = await env.DB.prepare(sql).bind(id).first<T>();
  if (!row) throw new ApiError(404, "NOT_FOUND", `${label} not found.`);
  return row;
}

export function nullableId(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}
