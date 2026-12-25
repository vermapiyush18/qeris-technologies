import {
  adminListQuerySchema,
  testimonialInputSchema,
  testimonialUpdateSchema,
  type TestimonialUpdateInput,
} from "@company/shared";
import type { Env, UserRow } from "../../env.js";
import { ApiError, dataResponse, validationError } from "../../http/errors.js";
import { parseQuery, readJsonBody } from "../../http/request.js";
import type { RouteDefinition } from "../../router.js";
import { writeAudit } from "../../services/audit.js";
import { mapTestimonial, type TestimonialRow } from "../../services/mappers.js";
import { containsText, newId, nowIso } from "../../services/utils.js";
import {
  assertReferenceExists,
  nullableId,
  parseInput,
  requireRow,
} from "./helpers.js";

const TESTIMONIAL_SELECT = `SELECT t.*, m.object_key AS avatar_object_key, m.alt_text AS avatar_alt_text
  FROM testimonials t LEFT JOIN media_assets m ON m.id = t.avatar_media_id`;

async function loadTestimonial(env: Env, id: string): Promise<TestimonialRow> {
  return requireRow<TestimonialRow>(
    env,
    `${TESTIMONIAL_SELECT} WHERE t.id = ?`,
    id,
    "Testimonial",
  );
}

async function saveTestimonial(
  env: Env,
  actor: UserRow,
  existing: TestimonialRow | null,
  input: TestimonialUpdateInput,
): Promise<TestimonialRow> {
  const nextStatus = input.status ?? existing?.status ?? "draft";
  const nextConsent =
    input.consentConfirmed ?? (existing ? existing.consent_confirmed === 1 : false);
  if (nextStatus === "published" && !nextConsent) {
    throw validationError([
      { path: ["consentConfirmed"], message: "Record consent before publishing a testimonial." },
    ]);
  }

  const nextAvatarId =
    input.avatarMediaId !== undefined
      ? nullableId(input.avatarMediaId)
      : (existing?.avatar_media_id ?? null);
  const nextProjectId =
    input.projectId !== undefined ? nullableId(input.projectId) : (existing?.project_id ?? null);
  if (input.avatarMediaId !== undefined) {
    await assertReferenceExists(env, "media_assets", nextAvatarId, "avatarMediaId", "Avatar");
  }
  if (input.projectId !== undefined) {
    await assertReferenceExists(env, "projects", nextProjectId, "projectId", "Project");
  }

  const now = nowIso();
  if (!existing) {
    const id = newId();
    await env.DB.prepare(
      `INSERT INTO testimonials
       (id, quote, author_name, author_role, company, avatar_media_id, project_id, source_url,
        consent_confirmed, status, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        id,
        input.quote!,
        input.authorName!,
        input.authorRole ?? "",
        input.company ?? "",
        nextAvatarId,
        nextProjectId,
        nullableId(input.sourceUrl),
        nextConsent ? 1 : 0,
        nextStatus,
        input.sortOrder ?? 0,
        now,
        now,
      )
      .run();
    await writeAudit(env, {
      actor,
      action: "testimonial.created",
      entityType: "testimonial",
      entityId: id,
      summary: `Created testimonial for ${input.authorName}`,
      metadata: { status: nextStatus },
    });
    return loadTestimonial(env, id);
  }

  const merged = {
    quote: input.quote ?? existing.quote,
    authorName: input.authorName ?? existing.author_name,
    authorRole: input.authorRole ?? existing.author_role,
    company: input.company ?? existing.company,
    avatarMediaId: nextAvatarId,
    projectId: nextProjectId,
    sourceUrl:
      input.sourceUrl !== undefined ? nullableId(input.sourceUrl) : existing.source_url,
    consentConfirmed: nextConsent,
    status: nextStatus,
    sortOrder: input.sortOrder ?? existing.sort_order,
  };
  await env.DB.prepare(
    `UPDATE testimonials SET quote = ?, author_name = ?, author_role = ?, company = ?,
      avatar_media_id = ?, project_id = ?, source_url = ?, consent_confirmed = ?, status = ?,
      sort_order = ?, updated_at = ? WHERE id = ?`,
  )
    .bind(
      merged.quote,
      merged.authorName,
      merged.authorRole,
      merged.company,
      merged.avatarMediaId,
      merged.projectId,
      merged.sourceUrl,
      merged.consentConfirmed ? 1 : 0,
      merged.status,
      merged.sortOrder,
      now,
      existing.id,
    )
    .run();
  await writeAudit(env, {
    actor,
    action: "testimonial.updated",
    entityType: "testimonial",
    entityId: existing.id,
    summary: `Updated testimonial for ${merged.authorName}`,
    metadata: { status: merged.status },
  });
  return loadTestimonial(env, existing.id);
}

export const testimonialAdminRoutes: RouteDefinition[] = [
  {
    method: "GET",
    path: "/api/v1/admin/testimonials",
    auth: "owner",
    handler: async ({ env, url }) => {
      const query = parseQuery(url, adminListQuerySchema);
      const where: string[] = [];
      const binds: unknown[] = [];
      if (query.status) {
        where.push("t.status = ?");
        binds.push(query.status);
      }
      if (query.q) {
        where.push(
          `(${containsText("t.quote")} OR ${containsText("t.author_name")} OR ${containsText("t.company")})`,
        );
        binds.push(query.q, query.q, query.q);
      }
      const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const totalRow = await env.DB.prepare(
        `SELECT COUNT(*) AS total FROM testimonials t ${whereSql}`,
      )
        .bind(...binds)
        .first<{ total: number }>();
      const rows = await env.DB.prepare(
        `${TESTIMONIAL_SELECT} ${whereSql} ORDER BY t.sort_order ASC, t.updated_at DESC LIMIT ? OFFSET ?`,
      )
        .bind(...binds, query.limit, query.offset)
        .all<TestimonialRow>();
      return dataResponse(rows.results.map((row) => mapTestimonial(row, env)), {
        total: totalRow?.total ?? 0,
        limit: query.limit,
        offset: query.offset,
      });
    },
  },
  {
    method: "POST",
    path: "/api/v1/admin/testimonials",
    auth: "owner",
    handler: async ({ request, env, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const raw = await readJsonBody(request, 64 * 1024);
      const input = parseInput(testimonialInputSchema, raw);
      const row = await saveTestimonial(env, user, null, input);
      return dataResponse(mapTestimonial(row, env), undefined, { status: 201 });
    },
  },
  {
    method: "GET",
    path: "/api/v1/admin/testimonials/:id",
    auth: "owner",
    handler: async ({ env, params }) =>
      dataResponse(mapTestimonial(await loadTestimonial(env, params.id!), env)),
  },
  {
    method: "PATCH",
    path: "/api/v1/admin/testimonials/:id",
    auth: "owner",
    handler: async ({ request, env, params, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const existing = await loadTestimonial(env, params.id!);
      const raw = await readJsonBody(request, 64 * 1024);
      const input = parseInput(testimonialUpdateSchema, raw);
      const row = await saveTestimonial(env, user, existing, input);
      return dataResponse(mapTestimonial(row, env));
    },
  },
  {
    method: "DELETE",
    path: "/api/v1/admin/testimonials/:id",
    auth: "owner",
    handler: async ({ env, params, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const existing = await loadTestimonial(env, params.id!);
      if (existing.status === "published") {
        throw new ApiError(
          409,
          "PUBLISHED_CONTENT",
          "Unpublish or archive this testimonial before deleting it.",
        );
      }
      await env.DB.prepare("DELETE FROM testimonials WHERE id = ?").bind(existing.id).run();
      await writeAudit(env, {
        actor: user,
        action: "testimonial.deleted",
        entityType: "testimonial",
        entityId: existing.id,
        summary: "Deleted testimonial",
      });
      return dataResponse({ deleted: true });
    },
  },
];
