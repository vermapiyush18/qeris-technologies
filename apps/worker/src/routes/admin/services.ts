import {
  adminListQuerySchema,
  serviceInputSchema,
  serviceReorderSchema,
  serviceUpdateSchema,
  statusOnlySchema,
  type ServiceUpdateInput,
} from "@company/shared";
import type { Env, UserRow } from "../../env.js";
import { ApiError, dataResponse, validationError } from "../../http/errors.js";
import { parseQuery, readJsonBody } from "../../http/request.js";
import type { RouteDefinition } from "../../router.js";
import { writeAudit } from "../../services/audit.js";
import {
  mapService,
  mapServiceSummary,
  type ServiceRow,
} from "../../services/mappers.js";
import { containsText, newId, nowIso } from "../../services/utils.js";
import {
  assertReferenceExists,
  assertSlugAvailable,
  nullableId,
  parseInput,
  requireRow,
} from "./helpers.js";

const SERVICE_SELECT =
  "SELECT s.*, m.object_key AS hero_object_key FROM services s LEFT JOIN media_assets m ON m.id = s.hero_image_media_id";

async function loadService(env: Env, id: string): Promise<ServiceRow> {
  return requireRow<ServiceRow>(env, `${SERVICE_SELECT} WHERE s.id = ?`, id, "Service");
}

function splitLegacyTags(input: string): string[] {
  try {
    const parsed = JSON.parse(input) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

async function saveService(
  env: Env,
  actor: UserRow,
  existing: ServiceRow | null,
  input: ServiceUpdateInput,
): Promise<ServiceRow> {
  if (input.slug !== undefined) {
    await assertSlugAvailable(env, "services", input.slug, existing?.id);
  }
  const heroImageMediaId =
    input.heroImageMediaId !== undefined
      ? nullableId(input.heroImageMediaId)
      : (existing?.hero_image_media_id ?? null);
  if (input.heroImageMediaId !== undefined) {
    await assertReferenceExists(env, "media_assets", heroImageMediaId, "heroImageMediaId", "Hero image");
  }

  const nextStatus = input.status ?? existing?.status ?? "draft";
  const now = nowIso();
  const existingPublishedAt = existing?.published_at ?? null;
  let publishedAt = existingPublishedAt;
  if (input.publishedAt !== undefined) {
    publishedAt =
      nextStatus === "published" && !input.publishedAt
        ? (existingPublishedAt ?? now)
        : (input.publishedAt ?? null);
  } else if (nextStatus === "published") {
    publishedAt = existingPublishedAt ?? now;
  }

  if (!existing) {
    const id = newId();
    await env.DB.prepare(
      `INSERT INTO services
       (id, slug, name, tagline, summary, intro, problems, solutions, capabilities, technologies,
        approach, faqs, animation_key, hero_image_media_id, seo_title, seo_description, status,
        sort_order, published_at, created_at, updated_at, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        id,
        input.slug!,
        input.name!,
        input.tagline ?? "",
        input.summary!,
        input.intro!,
        JSON.stringify(input.problems ?? []),
        JSON.stringify(input.solutions ?? []),
        JSON.stringify(input.capabilities ?? []),
        JSON.stringify(input.technologies ?? []),
        JSON.stringify(input.approach ?? []),
        JSON.stringify(input.faqs ?? []),
        input.animationKey!,
        heroImageMediaId,
        input.seoTitle ?? "",
        input.seoDescription ?? "",
        nextStatus,
        input.sortOrder ?? 0,
        publishedAt,
        now,
        now,
        actor.id,
        actor.id,
      )
      .run();
    await writeAudit(env, {
      actor,
      action: "service.created",
      entityType: "service",
      entityId: id,
      summary: `Created service: ${input.name}`,
      metadata: { status: nextStatus },
    });
    return loadService(env, id);
  }

  const merged = {
    name: input.name ?? existing.name,
    slug: input.slug ?? existing.slug,
    tagline: input.tagline ?? existing.tagline,
    summary: input.summary ?? existing.summary,
    intro: input.intro ?? existing.intro,
    problems: input.problems ?? splitLegacyTags(existing.problems),
    solutions: input.solutions ?? splitLegacyTags(existing.solutions),
    capabilities: input.capabilities ?? splitLegacyTags(existing.capabilities),
    technologies: input.technologies ?? splitLegacyTags(existing.technologies),
    approach: input.approach ?? splitLegacyTags(existing.approach),
    faqs: input.faqs ?? splitLegacyTags(existing.faqs),
    animationKey: input.animationKey ?? existing.animation_key,
    heroImageMediaId,
    seoTitle: input.seoTitle ?? existing.seo_title,
    seoDescription: input.seoDescription ?? existing.seo_description,
    status: nextStatus,
    sortOrder: input.sortOrder ?? existing.sort_order,
    publishedAt,
  };

  await env.DB.prepare(
    `UPDATE services SET name = ?, slug = ?, tagline = ?, summary = ?, intro = ?, problems = ?,
      solutions = ?, capabilities = ?, technologies = ?, approach = ?, faqs = ?, animation_key = ?,
      hero_image_media_id = ?, seo_title = ?, seo_description = ?, status = ?, sort_order = ?,
      published_at = ?, updated_at = ?, updated_by = ? WHERE id = ?`,
  )
    .bind(
      merged.name,
      merged.slug,
      merged.tagline,
      merged.summary,
      merged.intro,
      JSON.stringify(merged.problems),
      JSON.stringify(merged.solutions),
      JSON.stringify(merged.capabilities),
      JSON.stringify(merged.technologies),
      JSON.stringify(merged.approach),
      JSON.stringify(merged.faqs),
      merged.animationKey,
      merged.heroImageMediaId,
      merged.seoTitle,
      merged.seoDescription,
      merged.status,
      merged.sortOrder,
      merged.publishedAt,
      now,
      actor.id,
      existing.id,
    )
    .run();

  await writeAudit(env, {
    actor,
    action: "service.updated",
    entityType: "service",
    entityId: existing.id,
    summary: `Updated service: ${merged.name}`,
    metadata: { status: merged.status },
  });
  if (existing.status !== nextStatus) {
    if (nextStatus === "published") {
      await writeAudit(env, {
        actor,
        action: "service.published",
        entityType: "service",
        entityId: existing.id,
        summary: `Published service: ${merged.name}`,
      });
    } else if (nextStatus === "draft") {
      await writeAudit(env, {
        actor,
        action: "service.unpublished",
        entityType: "service",
        entityId: existing.id,
        summary: `Unpublished service: ${merged.name}`,
      });
    } else if (nextStatus === "archived") {
      await writeAudit(env, {
        actor,
        action: "service.archived",
        entityType: "service",
        entityId: existing.id,
        summary: `Archived service: ${merged.name}`,
      });
    }
  }
  return loadService(env, existing.id);
}

export const serviceAdminRoutes: RouteDefinition[] = [
  {
    method: "GET",
    path: "/api/v1/admin/services",
    auth: "owner",
    handler: async ({ env, url }) => {
      const query = parseQuery(url, adminListQuerySchema);
      const where: string[] = [];
      const binds: unknown[] = [];
      if (query.status) {
        where.push("s.status = ?");
        binds.push(query.status);
      }
      if (query.q) {
        where.push(
          `(${containsText("s.name")} OR ${containsText("s.summary")} OR ${containsText("s.slug")})`,
        );
        binds.push(query.q, query.q, query.q);
      }
      const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const totalRow = await env.DB.prepare(
        `SELECT COUNT(*) AS total FROM services s ${whereSql}`,
      )
        .bind(...binds)
        .first<{ total: number }>();
      const rows = await env.DB.prepare(
        `${SERVICE_SELECT} ${whereSql} ORDER BY s.sort_order ASC, s.name ASC LIMIT ? OFFSET ?`,
      )
        .bind(...binds, query.limit, query.offset)
        .all<ServiceRow>();
      return dataResponse(rows.results.map((row) => mapService(row, env)), {
        total: totalRow?.total ?? 0,
        limit: query.limit,
        offset: query.offset,
      });
    },
  },
  {
    method: "POST",
    path: "/api/v1/admin/services",
    auth: "owner",
    handler: async ({ request, env, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const raw = await readJsonBody(request, 128 * 1024);
      const input = parseInput(serviceInputSchema, raw);
      await assertSlugAvailable(env, "services", input.slug);
      const row = await saveService(env, user, null, input);
      return dataResponse(mapService(row, env), undefined, { status: 201 });
    },
  },
  {
    method: "PATCH",
    path: "/api/v1/admin/services/reorder",
    auth: "owner",
    handler: async ({ request, env, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const raw = await readJsonBody(request, 16 * 1024);
      const input = parseInput(serviceReorderSchema, raw);
      const existingRows = await env.DB.prepare("SELECT id FROM services").all<{ id: string }>();
      const existingIds = existingRows.results.map((row) => row.id);
      const unique = new Set(input.ids);
      if (
        unique.size !== input.ids.length ||
        input.ids.length !== existingIds.length ||
        existingIds.some((id) => !unique.has(id))
      ) {
        throw validationError([
          { path: ["ids"], message: "Include every service id exactly once." },
        ]);
      }
      const now = nowIso();
      await env.DB.batch(
        input.ids.map((id, index) =>
          env.DB.prepare(
            "UPDATE services SET sort_order = ?, updated_at = ?, updated_by = ? WHERE id = ?",
          ).bind((index + 1) * 10, now, user.id, id),
        ),
      );
      await writeAudit(env, {
        actor: user,
        action: "service.reordered",
        entityType: "service",
        entityId: null,
        summary: "Reordered services",
        metadata: { count: input.ids.length },
      });
      const rows = await env.DB.prepare(
        `${SERVICE_SELECT} ORDER BY s.sort_order ASC, s.name ASC`,
      ).all<ServiceRow>();
      return dataResponse(rows.results.map((row) => mapServiceSummary(row, env)));
    },
  },
  {
    method: "GET",
    path: "/api/v1/admin/services/:id",
    auth: "owner",
    handler: async ({ env, params }) => dataResponse(mapService(await loadService(env, params.id!), env)),
  },
  {
    method: "PATCH",
    path: "/api/v1/admin/services/:id",
    auth: "owner",
    handler: async ({ request, env, params, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const existing = await loadService(env, params.id!);
      const raw = await readJsonBody(request, 128 * 1024);
      const input = parseInput(serviceUpdateSchema, raw);
      const row = await saveService(env, user, existing, input);
      return dataResponse(mapService(row, env));
    },
  },
  {
    method: "PATCH",
    path: "/api/v1/admin/services/:id/status",
    auth: "owner",
    handler: async ({ request, env, params, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const existing = await loadService(env, params.id!);
      const raw = await readJsonBody(request, 8 * 1024);
      const input = parseInput(statusOnlySchema, raw);
      const row = await saveService(env, user, existing, { status: input.status });
      return dataResponse(mapService(row, env));
    },
  },
  {
    method: "DELETE",
    path: "/api/v1/admin/services/:id",
    auth: "owner",
    handler: async ({ env, params, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const existing = await loadService(env, params.id!);
      if (existing.status === "published") {
        throw new ApiError(
          409,
          "PUBLISHED_CONTENT",
          "Unpublish or archive this service before deleting it.",
        );
      }
      if (existing.animation_key) {
        // Keep canonical services safe: deletion is allowed for non-published records only.
      }
      await env.DB.prepare("DELETE FROM services WHERE id = ?").bind(existing.id).run();
      await writeAudit(env, {
        actor: user,
        action: "service.deleted",
        entityType: "service",
        entityId: existing.id,
        summary: `Deleted service: ${existing.name}`,
      });
      return dataResponse({ deleted: true });
    },
  },
];
