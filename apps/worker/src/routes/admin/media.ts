import {
  mediaListQuerySchema,
  mediaMetadataSchema,
  parseMediaTags,
  type MediaAsset,
} from "@company/shared";
import type { Env } from "../../env.js";
import { ApiError, dataResponse } from "../../http/errors.js";
import { parseQuery, readJsonBody } from "../../http/request.js";
import type { RouteDefinition } from "../../router.js";
import { writeAudit } from "../../services/audit.js";
import {
  getMediaUsage,
  getMediaUsageForIds,
  mapMediaRow,
  uploadMedia,
  type MediaRow,
} from "../../services/media.js";
import { containsText, nowIso } from "../../services/utils.js";
import { parseInput, requireRow } from "./helpers.js";

async function loadMedia(env: Env, id: string): Promise<MediaRow> {
  return requireRow<MediaRow>(env, "SELECT * FROM media_assets WHERE id = ?", id, "Media");
}

function withUsage(asset: MediaAsset, usage: { published: number; drafts: number }) {
  return { ...asset, usage: { published: usage.published, drafts: usage.drafts } };
}

export const mediaAdminRoutes: RouteDefinition[] = [
  {
    method: "GET",
    path: "/api/v1/admin/media",
    auth: "owner",
    handler: async ({ env, url }) => {
      const query = parseQuery(url, mediaListQuerySchema);
      const where: string[] = [];
      const binds: unknown[] = [];
      if (query.category) {
        where.push("category = ?");
        binds.push(query.category);
      }
      if (query.q) {
        where.push(
          `(${containsText("filename")} OR ${containsText("title")} OR ${containsText("alt_text")} OR ${containsText("tags")})`,
        );
        binds.push(query.q, query.q, query.q, query.q);
      }
      const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const totalRow = await env.DB.prepare(
        `SELECT COUNT(*) AS total FROM media_assets ${whereSql}`,
      )
        .bind(...binds)
        .first<{ total: number }>();
      const rows = await env.DB.prepare(
        `SELECT * FROM media_assets ${whereSql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      )
        .bind(...binds, query.limit, query.offset)
        .all<MediaRow>();
      const usage = await getMediaUsageForIds(
        env,
        rows.results.map((row) => row.id),
      );
      return dataResponse(
        rows.results.map((row) =>
          withUsage(
            mapMediaRow(row, env),
            usage.get(row.id) ?? { published: 0, drafts: 0 },
          ),
        ),
        {
          total: totalRow?.total ?? 0,
          limit: query.limit,
          offset: query.offset,
        },
      );
    },
  },
  {
    method: "POST",
    path: "/api/v1/admin/media",
    auth: "owner",
    handler: async ({ request, env, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const asset = await uploadMedia(request, env, user);
      return dataResponse(
        withUsage(asset, { published: 0, drafts: 0 }),
        undefined,
        { status: 201 },
      );
    },
  },
  {
    method: "GET",
    path: "/api/v1/admin/media/:id",
    auth: "owner",
    handler: async ({ env, params }) => {
      const row = await loadMedia(env, params.id!);
      const usage = await getMediaUsage(env, row.id);
      return dataResponse({
        ...mapMediaRow(row, env),
        usage: { published: usage.published, drafts: usage.drafts },
        references: usage.references,
      });
    },
  },
  {
    method: "PATCH",
    path: "/api/v1/admin/media/:id",
    auth: "owner",
    handler: async ({ request, env, params, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const row = await loadMedia(env, params.id!);
      const raw = (await readJsonBody(request, 16 * 1024)) as Record<string, unknown> | null;
      const normalized =
        raw && typeof raw === "object" && !Array.isArray(raw)
          ? {
              ...raw,
              ...(typeof raw.tags === "string" ? { tags: parseMediaTags(raw.tags) } : {}),
            }
          : raw;
      const input = parseInput(mediaMetadataSchema, normalized);
      const nextTitle = input.title !== undefined ? input.title.trim() : row.title;
      const nextAlt = input.altText !== undefined ? input.altText.trim() : row.alt_text;
      const nextCategory = input.category !== undefined ? input.category : row.category;
      const nextTags =
        input.tags !== undefined
          ? (Array.isArray(input.tags) ? input.tags : parseMediaTags(input.tags) ?? [])
          : (JSON.parse(row.tags) as string[]);
      await env.DB.prepare(
        "UPDATE media_assets SET title = ?, alt_text = ?, category = ?, tags = ?, updated_at = ? WHERE id = ?",
      )
        .bind(nextTitle, nextAlt, nextCategory, JSON.stringify(nextTags), nowIso(), row.id)
        .run();
      await writeAudit(env, {
        actor: user,
        action: "media.updated",
        entityType: "media",
        entityId: row.id,
        summary: `Updated media metadata: ${row.filename}`,
      });
      const updated = await loadMedia(env, row.id);
      const usage = await getMediaUsage(env, row.id);
      return dataResponse({
        ...mapMediaRow(updated, env),
        usage: { published: usage.published, drafts: usage.drafts },
        references: usage.references,
      });
    },
  },
  {
    method: "DELETE",
    path: "/api/v1/admin/media/:id",
    auth: "owner",
    handler: async ({ env, params, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const row = await loadMedia(env, params.id!);
      const usage = await getMediaUsage(env, row.id);
      if (usage.published > 0) {
        throw new ApiError(
          409,
          "MEDIA_IN_USE",
          "This media is referenced by published content or live settings. Remove those references before deleting it.",
          { references: usage.references.filter((ref) => ref.status === "published" || ref.status === "live") },
        );
      }
      await env.MEDIA.delete(row.object_key);
      await env.DB.prepare("DELETE FROM media_assets WHERE id = ?").bind(row.id).run();
      await writeAudit(env, {
        actor: user,
        action: "media.deleted",
        entityType: "media",
        entityId: row.id,
        summary: `Deleted media: ${row.filename}`,
      });
      return dataResponse({ deleted: true });
    },
  },
];
