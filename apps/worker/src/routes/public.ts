import {
  publicArticleQuerySchema,
  publicProjectQuerySchema,
  type ArticleSummary,
  type ProjectSummary,
  type ServiceSummary,
} from "@company/shared";
import type { Env } from "../env.js";
import { ApiError, dataResponse } from "../http/errors.js";
import { parseQuery } from "../http/request.js";
import type { RouteDefinition } from "../router.js";
import {
  mapArticle,
  mapArticleSummary,
  mapProject,
  mapProjectSummary,
  mapService,
  mapServiceSummary,
  mapTeamMember,
  mapTestimonial,
  type ArticleRow,
  type ProjectRow,
  type ServiceRow,
  type TeamRow,
  type TestimonialRow,
} from "../services/mappers.js";
import { buildPublicSettings } from "../services/settings.js";
import { containsText, mediaUrl } from "../services/utils.js";

const SERVICE_SELECT =
  "SELECT s.*, m.object_key AS hero_object_key FROM services s LEFT JOIN media_assets m ON m.id = s.hero_image_media_id";

const PROJECT_SELECT =
  `SELECT p.*, c.name AS category_name, m.object_key AS cover_object_key, m.alt_text AS cover_alt_text
   FROM projects p
   LEFT JOIN project_categories c ON c.id = p.category_id
   LEFT JOIN media_assets m ON m.id = p.cover_media_id`;

const ARTICLE_SELECT =
  `SELECT a.*, c.name AS category_name, m.object_key AS cover_object_key, m.alt_text AS cover_alt_text
   FROM articles a
   LEFT JOIN article_categories c ON c.id = a.category_id
   LEFT JOIN media_assets m ON m.id = a.cover_media_id`;

const TEAM_SELECT =
  `SELECT t.*, m.object_key AS image_object_key, m.alt_text AS image_alt_text
   FROM team_members t LEFT JOIN media_assets m ON m.id = t.image_media_id`;

const TESTIMONIAL_SELECT =
  `SELECT t.*, m.object_key AS avatar_object_key, m.alt_text AS avatar_alt_text
   FROM testimonials t LEFT JOIN media_assets m ON m.id = t.avatar_media_id`;

async function getRelatedProjects(
  env: Env,
  serviceId: string,
): Promise<ProjectSummary[]> {
  const rows = await env.DB.prepare(
    `${PROJECT_SELECT}
     JOIN project_services ps ON ps.project_id = p.id
     WHERE ps.service_id = ? AND p.status = 'published'
     ORDER BY p.featured DESC, p.sort_order ASC, p.published_at DESC`,
  )
    .bind(serviceId)
    .all<ProjectRow>();
  return rows.results.map((row) => mapProjectSummary(row, env));
}

async function getProjectGallery(env: Env, projectId: string) {
  const rows = await env.DB.prepare(
    `SELECT pm.media_asset_id, pm.caption, pm.sort_order, m.id, m.object_key, m.alt_text, m.width, m.height
     FROM project_media pm JOIN media_assets m ON m.id = pm.media_asset_id
     WHERE pm.project_id = ? ORDER BY pm.sort_order ASC, m.created_at ASC`,
  )
    .bind(projectId)
    .all<{
      media_asset_id: string;
      caption: string;
      sort_order: number;
      id: string;
      object_key: string;
      alt_text: string;
      width: number | null;
      height: number | null;
    }>();
  return rows.results.map((row) => ({
    id: row.id,
    mediaAssetId: row.media_asset_id,
    url: mediaUrl(row.id, row.object_key, env) ?? `/api/v1/media/${encodeURIComponent(row.id)}/file`,
    caption: row.caption,
    altText: row.alt_text,
    width: row.width,
    height: row.height,
    sortOrder: row.sort_order,
  }));
}

export const publicRoutes: RouteDefinition[] = [
  {
    method: "GET",
    path: "/api/v1/health",
    auth: "none",
    handler: ({ env }) =>
      dataResponse({ status: "ok", environment: env.ENVIRONMENT || "development" }),
  },
  {
    method: "GET",
    path: "/api/v1/settings/public",
    auth: "none",
    handler: async ({ env }) => dataResponse(await buildPublicSettings(env)),
  },
  {
    method: "GET",
    path: "/api/v1/services",
    auth: "none",
    handler: async ({ env }) => {
      const rows = await env.DB.prepare(
        `${SERVICE_SELECT} WHERE s.status = 'published' ORDER BY s.sort_order ASC, s.name ASC`,
      ).all<ServiceRow>();
      return dataResponse(rows.results.map((row) => mapServiceSummary(row, env)));
    },
  },
  {
    method: "GET",
    path: "/api/v1/services/:slug",
    auth: "none",
    handler: async ({ env, params }) => {
      const row = await env.DB.prepare(
        `${SERVICE_SELECT} WHERE s.slug = ? AND s.status = 'published'`,
      )
        .bind(params.slug)
        .first<ServiceRow>();
      if (!row) throw new ApiError(404, "NOT_FOUND", "Service not found.");
      const relatedProjects = await getRelatedProjects(env, row.id);
      return dataResponse({ ...mapService(row, env), relatedProjects });
    },
  },
  {
    method: "GET",
    path: "/api/v1/projects",
    auth: "none",
    handler: async ({ env, url }) => {
      const query = parseQuery(url, publicProjectQuerySchema);
      const where: string[] = ["p.status = 'published'"];
      const binds: unknown[] = [];
      if (query.category) {
        where.push("c.slug = ?");
        binds.push(query.category);
      }
      if (query.type) {
        where.push("p.project_type = ?");
        binds.push(query.type);
      }
      if (query.q) {
        where.push(
          `(${containsText("p.title")} OR ${containsText("p.short_description")} OR ${containsText("p.technologies")})`,
        );
        binds.push(query.q, query.q, query.q);
      }
      if (query.featured === "1") where.push("p.featured = 1");
      if (query.featured === "0") where.push("p.featured = 0");
      const whereSql = `WHERE ${where.join(" AND ")}`;
      const totalRow = await env.DB.prepare(
        `SELECT COUNT(*) AS total FROM projects p LEFT JOIN project_categories c ON c.id = p.category_id ${whereSql}`,
      )
        .bind(...binds)
        .first<{ total: number }>();
      const rows = await env.DB.prepare(
        `${PROJECT_SELECT} ${whereSql} ORDER BY p.featured DESC, p.sort_order ASC, p.published_at DESC LIMIT ? OFFSET ?`,
      )
        .bind(...binds, query.limit, query.offset)
        .all<ProjectRow>();
      return dataResponse(
        rows.results.map((row) => mapProjectSummary(row, env)),
        { total: totalRow?.total ?? 0, limit: query.limit, offset: query.offset },
      );
    },
  },
  {
    method: "GET",
    path: "/api/v1/projects/:slug",
    auth: "none",
    handler: async ({ env, params }) => {
      const row = await env.DB.prepare(
        `${PROJECT_SELECT} WHERE p.slug = ? AND p.status = 'published'`,
      )
        .bind(params.slug)
        .first<ProjectRow>();
      if (!row) throw new ApiError(404, "NOT_FOUND", "Project not found.");

      const galleryRows = await getProjectGallery(env, row.id);
      const gallery = galleryRows.map(({ mediaAssetId: _mediaAssetId, sortOrder: _sortOrder, ...item }) => item);

      const serviceRows = await env.DB.prepare(
        `${SERVICE_SELECT}
         JOIN project_services ps ON ps.service_id = s.id
         WHERE ps.project_id = ? AND s.status = 'published' ORDER BY s.sort_order ASC`,
      )
        .bind(row.id)
        .all<ServiceRow>();
      const linkedServices = serviceRows.results.map((service) => mapServiceSummary(service, env));
      const serviceIds = serviceRows.results.map((service) => service.id);

      return dataResponse({
        ...mapProject(row, env),
        gallery,
        serviceIds,
        linkedServices,
      });
    },
  },
  {
    method: "GET",
    path: "/api/v1/project-categories",
    auth: "none",
    handler: async ({ env }) => {
      const rows = await env.DB.prepare(
        `SELECT c.id, c.name, c.slug, c.sort_order FROM project_categories c
         WHERE EXISTS (SELECT 1 FROM projects p WHERE p.category_id = c.id AND p.status = 'published')
         ORDER BY c.name COLLATE NOCASE ASC`,
      ).all<{ id: string; name: string; slug: string; sort_order: number }>();
      return dataResponse(
        rows.results.map((row) => ({
          id: row.id,
          name: row.name,
          slug: row.slug,
          sortOrder: row.sort_order,
        })),
      );
    },
  },
  {
    method: "GET",
    path: "/api/v1/articles",
    auth: "none",
    handler: async ({ env, url }) => {
      const query = parseQuery(url, publicArticleQuerySchema);
      const where: string[] = ["a.status = 'published'"];
      const binds: unknown[] = [];
      if (query.category) {
        where.push("c.slug = ?");
        binds.push(query.category);
      }
      if (query.q) {
        where.push(
          `(${containsText("a.title")} OR ${containsText("a.summary")} OR ${containsText("a.author_name")})`,
        );
        binds.push(query.q, query.q, query.q);
      }
      const whereSql = `WHERE ${where.join(" AND ")}`;
      const totalRow = await env.DB.prepare(
        `SELECT COUNT(*) AS total FROM articles a LEFT JOIN article_categories c ON c.id = a.category_id ${whereSql}`,
      )
        .bind(...binds)
        .first<{ total: number }>();
      const rows = await env.DB.prepare(
        `${ARTICLE_SELECT} ${whereSql} ORDER BY a.published_at DESC, a.created_at DESC LIMIT ? OFFSET ?`,
      )
        .bind(...binds, query.limit, query.offset)
        .all<ArticleRow>();
      return dataResponse(
        rows.results.map((row) => mapArticleSummary(row, env)),
        { total: totalRow?.total ?? 0, limit: query.limit, offset: query.offset },
      );
    },
  },
  {
    method: "GET",
    path: "/api/v1/articles/:slug",
    auth: "none",
    handler: async ({ env, params }) => {
      const row = await env.DB.prepare(
        `${ARTICLE_SELECT} WHERE a.slug = ? AND a.status = 'published'`,
      )
        .bind(params.slug)
        .first<ArticleRow>();
      if (!row) throw new ApiError(404, "NOT_FOUND", "Article not found.");
      const relatedRows = await env.DB.prepare(
        `${ARTICLE_SELECT}
         WHERE a.status = 'published' AND a.id != ? AND (? IS NULL OR a.category_id = ?)
         ORDER BY a.published_at DESC, a.created_at DESC LIMIT 3`,
      )
        .bind(row.id, row.category_id, row.category_id)
        .all<ArticleRow>();
      const related: ArticleSummary[] = relatedRows.results.map((item) => mapArticleSummary(item, env));
      return dataResponse(mapArticle(row, env, related));
    },
  },
  {
    method: "GET",
    path: "/api/v1/article-categories",
    auth: "none",
    handler: async ({ env }) => {
      const rows = await env.DB.prepare(
        `SELECT c.id, c.name, c.slug, c.sort_order FROM article_categories c
         WHERE EXISTS (SELECT 1 FROM articles a WHERE a.category_id = c.id AND a.status = 'published')
         ORDER BY c.name COLLATE NOCASE ASC`,
      ).all<{ id: string; name: string; slug: string; sort_order: number }>();
      return dataResponse(
        rows.results.map((row) => ({
          id: row.id,
          name: row.name,
          slug: row.slug,
          sortOrder: row.sort_order,
        })),
      );
    },
  },
  {
    method: "GET",
    path: "/api/v1/team",
    auth: "none",
    handler: async ({ env }) => {
      const rows = await env.DB.prepare(
        `${TEAM_SELECT} WHERE t.status = 'published' ORDER BY t.sort_order ASC, t.name ASC`,
      ).all<TeamRow>();
      return dataResponse(rows.results.map((row) => mapTeamMember(row, env)));
    },
  },
  {
    method: "GET",
    path: "/api/v1/testimonials",
    auth: "none",
    handler: async ({ env }) => {
      const rows = await env.DB.prepare(
        `${TESTIMONIAL_SELECT} WHERE t.status = 'published' AND t.consent_confirmed = 1 ORDER BY t.sort_order ASC`,
      ).all<TestimonialRow>();
      return dataResponse(rows.results.map((row) => mapTestimonial(row, env)));
    },
  },
  {
    method: "GET",
    path: "/api/v1/media/:id/file",
    auth: "none",
    handler: async ({ env, request, params }) => {
      const row = await env.DB.prepare(
        "SELECT id, object_key, filename, content_type, size_bytes FROM media_assets WHERE id = ?",
      )
        .bind(params.id)
        .first<{
          id: string;
          object_key: string;
          filename: string;
          content_type: string;
          size_bytes: number;
        }>();
      if (!row) throw new ApiError(404, "NOT_FOUND", "Media not found.");

      const base = (env.R2_PUBLIC_BASE_URL ?? "").trim();
      if (base) {
        return Response.redirect(mediaUrl(row.id, row.object_key, env)!, 302);
      }

      const object = await env.MEDIA.get(row.object_key);
      if (!object) throw new ApiError(404, "NOT_FOUND", "Media file not found.");

      const headers = new Headers({
        "Content-Type": row.content_type,
        "Content-Length": String(row.size_bytes),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": `inline; filename="${row.filename.replace(/["\\\r\n]/g, "_")}"`,
        ETag: object.httpEtag,
      });
      if (request.method === "HEAD") {
        return new Response(null, { status: 200, headers });
      }
      return new Response(object.body, { status: 200, headers });
    },
  },
];

export const publicRouteHelpers = {
  getProjectGallery,
  getRelatedProjects,
};
