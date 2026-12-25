import {
  adminListQuerySchema,
  categoryInputSchema,
  projectInputSchema,
  projectUpdateSchema,
  type ProjectSummary,
} from "@company/shared";
import type { Env } from "../../env.js";
import { ApiError, dataResponse, validationError } from "../../http/errors.js";
import { parseQuery, readJsonBody } from "../../http/request.js";
import type { RouteDefinition } from "../../router.js";
import { writeAudit } from "../../services/audit.js";
import {
  mapProject,
  mapProjectSummary,
  type ProjectRow,
} from "../../services/mappers.js";
import { containsText, mediaUrl, newId, nowIso, slugify } from "../../services/utils.js";
import {
  assertCategoryNameAvailable,
  assertReferenceExists,
  assertSlugAvailable,
  nullableId,
  parseInput,
  requireRow,
} from "./helpers.js";

const PROJECT_SELECT = `SELECT p.*, c.name AS category_name, m.object_key AS cover_object_key, m.alt_text AS cover_alt_text
  FROM projects p
  LEFT JOIN project_categories c ON c.id = p.category_id
  LEFT JOIN media_assets m ON m.id = p.cover_media_id`;

interface ProjectGalleryAdmin {
  id: string;
  mediaAssetId: string;
  url: string;
  caption: string;
  altText: string;
  width: number | null;
  height: number | null;
  sortOrder: number;
}

async function loadProjectDetail(env: Env, id: string) {
  const row = await requireRow<ProjectRow>(
    env,
    `${PROJECT_SELECT} WHERE p.id = ?`,
    id,
    "Project",
  );
  const [galleryRows, serviceRows] = await Promise.all([
    env.DB.prepare(
      `SELECT pm.media_asset_id, pm.caption, pm.sort_order, m.id, m.object_key, m.alt_text, m.width, m.height
       FROM project_media pm JOIN media_assets m ON m.id = pm.media_asset_id
       WHERE pm.project_id = ? ORDER BY pm.sort_order ASC, m.created_at ASC`,
    )
      .bind(id)
      .all<{
        media_asset_id: string;
        caption: string;
        sort_order: number;
        id: string;
        object_key: string;
        alt_text: string;
        width: number | null;
        height: number | null;
      }>(),
    env.DB.prepare(
      "SELECT service_id FROM project_services WHERE project_id = ? ORDER BY service_id ASC",
    )
      .bind(id)
      .all<{ service_id: string }>(),
  ]);

  const gallery: ProjectGalleryAdmin[] = galleryRows.results.map((item) => ({
    id: item.media_asset_id,
    mediaAssetId: item.media_asset_id,
    url: mediaUrl(item.id, item.object_key, env) ?? `/api/v1/media/${encodeURIComponent(item.id)}/file`,
    caption: item.caption,
    altText: item.alt_text,
    width: item.width,
    height: item.height,
    sortOrder: item.sort_order,
  }));

  return {
    ...mapProject(row, env),
    gallery,
    serviceIds: serviceRows.results.map((item) => item.service_id),
    linkedServices: [] as ProjectSummary[],
  };
}

async function validateRelations(
  env: Env,
  input: {
    categoryId?: string | null;
    coverMediaId?: string | null;
    serviceIds?: string[];
    gallery?: Array<{ mediaAssetId: string }>;
  },
): Promise<void> {
  if (input.categoryId) {
    await assertReferenceExists(env, "project_categories", input.categoryId, "categoryId", "Category");
  }
  if (input.coverMediaId) {
    await assertReferenceExists(env, "media_assets", input.coverMediaId, "coverMediaId", "Cover media");
  }
  for (let index = 0; index < (input.serviceIds?.length ?? 0); index += 1) {
    await assertReferenceExists(
      env,
      "services",
      input.serviceIds![index],
      `serviceIds.${index}`,
      "Service",
    );
  }
  if (input.gallery) {
    const seenGallery = new Set<string>();
    for (const item of input.gallery) {
      if (seenGallery.has(item.mediaAssetId)) {
        throw validationError([
          { path: ["gallery"], message: "Each gallery image can appear only once." },
        ]);
      }
      seenGallery.add(item.mediaAssetId);
      await assertReferenceExists(env, "media_assets", item.mediaAssetId, "gallery", "Gallery media");
    }
  }
}

function publishTimestamp(
  nextStatus: string,
  existingPublishedAt: string | null,
  explicitPublishedAt: string | null | undefined,
  now: string,
): string | null {
  if (explicitPublishedAt !== undefined) {
    if (nextStatus === "published" && !explicitPublishedAt) return existingPublishedAt ?? now;
    return explicitPublishedAt;
  }
  if (nextStatus === "published") return existingPublishedAt ?? now;
  return existingPublishedAt;
}

export const projectAdminRoutes: RouteDefinition[] = [
  {
    method: "GET",
    path: "/api/v1/admin/projects",
    auth: "owner",
    handler: async ({ env, url }) => {
      const query = parseQuery(url, adminListQuerySchema);
      const where: string[] = [];
      const binds: unknown[] = [];
      if (query.status) {
        where.push("p.status = ?");
        binds.push(query.status);
      }
      if (query.q) {
        where.push(
          `(${containsText("p.title")} OR ${containsText("p.short_description")} OR ${containsText("p.slug")})`,
        );
        binds.push(query.q, query.q, query.q);
      }
      const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const totalRow = await env.DB.prepare(
        `SELECT COUNT(*) AS total FROM projects p ${whereSql}`,
      )
        .bind(...binds)
        .first<{ total: number }>();
      const rows = await env.DB.prepare(
        `${PROJECT_SELECT} ${whereSql}
         ORDER BY p.featured DESC, p.sort_order ASC, p.updated_at DESC LIMIT ? OFFSET ?`,
      )
        .bind(...binds, query.limit, query.offset)
        .all<ProjectRow>();
      return dataResponse(rows.results.map((row) => mapProjectSummary(row, env)), {
        total: totalRow?.total ?? 0,
        limit: query.limit,
        offset: query.offset,
      });
    },
  },
  {
    method: "POST",
    path: "/api/v1/admin/projects",
    auth: "owner",
    handler: async ({ request, env, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const raw = await readJsonBody(request, 64 * 1024);
      const input = parseInput(projectInputSchema, raw);
      await assertSlugAvailable(env, "projects", input.slug);
      const categoryId = nullableId(input.categoryId);
      const coverMediaId = nullableId(input.coverMediaId);
      await validateRelations(env, {
        categoryId,
        coverMediaId,
        serviceIds: input.serviceIds,
        gallery: input.gallery,
      });

      const id = newId();
      const now = nowIso();
      const publishedAt = publishTimestamp(input.status, null, input.publishedAt, now);
      const statements: D1PreparedStatement[] = [
        env.DB.prepare(
          `INSERT INTO projects
           (id, title, slug, category_id, project_type, short_description, overview, problem, solution,
            approach, challenges, features, technologies, outcomes, cover_media_id, video_url, live_url,
            repo_url, seo_title, seo_description, status, featured, sort_order, published_at,
            created_at, updated_at, created_by, updated_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).bind(
          id,
          input.title,
          input.slug,
          categoryId,
          input.projectType,
          input.shortDescription,
          input.overview,
          input.problem,
          input.solution,
          input.approach,
          input.challenges,
          JSON.stringify(input.features),
          JSON.stringify(input.technologies),
          JSON.stringify(input.outcomes),
          coverMediaId,
          nullableId(input.videoUrl),
          nullableId(input.liveUrl),
          nullableId(input.repoUrl),
          input.seoTitle,
          input.seoDescription,
          input.status,
          input.featured ? 1 : 0,
          input.sortOrder,
          publishedAt,
          now,
          now,
          user.id,
          user.id,
        ),
      ];
      input.gallery.forEach((item, index) => {
        statements.push(
          env.DB.prepare(
            "INSERT INTO project_media (project_id, media_asset_id, caption, sort_order) VALUES (?, ?, ?, ?)",
          ).bind(id, item.mediaAssetId, item.caption, index * 10),
        );
      });
      input.serviceIds.forEach((serviceId) => {
        statements.push(
          env.DB.prepare(
            "INSERT INTO project_services (project_id, service_id) VALUES (?, ?)",
          ).bind(id, serviceId),
        );
      });
      await env.DB.batch(statements);

      await writeAudit(env, {
        actor: user,
        action: "project.created",
        entityType: "project",
        entityId: id,
        summary: `Created project: ${input.title}`,
        metadata: { status: input.status, slug: input.slug },
      });
      if (input.status === "published") {
        await writeAudit(env, {
          actor: user,
          action: "project.published",
          entityType: "project",
          entityId: id,
          summary: `Published project: ${input.title}`,
        });
      }
      return dataResponse(await loadProjectDetail(env, id), undefined, { status: 201 });
    },
  },
  {
    method: "GET",
    path: "/api/v1/admin/projects/:id",
    auth: "owner",
    handler: async ({ env, params }) => dataResponse(await loadProjectDetail(env, params.id!)),
  },
  {
    method: "PATCH",
    path: "/api/v1/admin/projects/:id",
    auth: "owner",
    handler: async ({ request, env, params, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const id = params.id!;
      const existing = await requireRow<ProjectRow>(
        env,
        `${PROJECT_SELECT} WHERE p.id = ?`,
        id,
        "Project",
      );
      const raw = await readJsonBody(request, 64 * 1024);
      const input = parseInput(projectUpdateSchema, raw);

      if (input.slug !== undefined) {
        await assertSlugAvailable(env, "projects", input.slug, id);
      }
      const nextCategoryId =
        input.categoryId !== undefined ? nullableId(input.categoryId) : existing.category_id;
      const nextCoverId =
        input.coverMediaId !== undefined ? nullableId(input.coverMediaId) : existing.cover_media_id;
      await validateRelations(env, {
        ...(input.categoryId !== undefined ? { categoryId: nextCategoryId } : {}),
        ...(input.coverMediaId !== undefined ? { coverMediaId: nextCoverId } : {}),
        ...(input.serviceIds !== undefined ? { serviceIds: input.serviceIds } : {}),
        ...(input.gallery !== undefined ? { gallery: input.gallery } : {}),
      });

      const nextStatus = input.status ?? existing.status;
      const now = nowIso();
      const publishedAt = publishTimestamp(
        nextStatus,
        existing.published_at,
        input.publishedAt,
        now,
      );

      const merged = {
        title: input.title ?? existing.title,
        slug: input.slug ?? existing.slug,
        categoryId: nextCategoryId,
        projectType: input.projectType ?? existing.project_type,
        shortDescription: input.shortDescription ?? existing.short_description,
        overview: input.overview ?? existing.overview,
        problem: input.problem ?? existing.problem,
        solution: input.solution ?? existing.solution,
        approach: input.approach ?? existing.approach,
        challenges: input.challenges ?? existing.challenges,
        features: input.features ?? (JSON.parse(existing.features) as string[]),
        technologies: input.technologies ?? (JSON.parse(existing.technologies) as string[]),
        outcomes: input.outcomes ?? (JSON.parse(existing.outcomes) as string[]),
        coverMediaId: nextCoverId,
        videoUrl: input.videoUrl !== undefined ? nullableId(input.videoUrl) : existing.video_url,
        liveUrl: input.liveUrl !== undefined ? nullableId(input.liveUrl) : existing.live_url,
        repoUrl: input.repoUrl !== undefined ? nullableId(input.repoUrl) : existing.repo_url,
        seoTitle: input.seoTitle ?? existing.seo_title,
        seoDescription: input.seoDescription ?? existing.seo_description,
        status: nextStatus,
        featured: input.featured ?? Boolean(existing.featured),
        sortOrder: input.sortOrder ?? existing.sort_order,
        publishedAt,
      };

      const statements: D1PreparedStatement[] = [
        env.DB.prepare(
          `UPDATE projects SET title = ?, slug = ?, category_id = ?, project_type = ?,
            short_description = ?, overview = ?, problem = ?, solution = ?, approach = ?, challenges = ?,
            features = ?, technologies = ?, outcomes = ?, cover_media_id = ?, video_url = ?, live_url = ?,
            repo_url = ?, seo_title = ?, seo_description = ?, status = ?, featured = ?, sort_order = ?,
            published_at = ?, updated_at = ?, updated_by = ? WHERE id = ?`,
        ).bind(
          merged.title,
          merged.slug,
          merged.categoryId,
          merged.projectType,
          merged.shortDescription,
          merged.overview,
          merged.problem,
          merged.solution,
          merged.approach,
          merged.challenges,
          JSON.stringify(merged.features),
          JSON.stringify(merged.technologies),
          JSON.stringify(merged.outcomes),
          merged.coverMediaId,
          merged.videoUrl,
          merged.liveUrl,
          merged.repoUrl,
          merged.seoTitle,
          merged.seoDescription,
          merged.status,
          merged.featured ? 1 : 0,
          merged.sortOrder,
          merged.publishedAt,
          now,
          user.id,
          id,
        ),
      ];

      if (input.gallery !== undefined) {
        statements.push(
          env.DB.prepare("DELETE FROM project_media WHERE project_id = ?").bind(id),
        );
        input.gallery.forEach((item, index) => {
          statements.push(
            env.DB.prepare(
              "INSERT INTO project_media (project_id, media_asset_id, caption, sort_order) VALUES (?, ?, ?, ?)",
            ).bind(id, item.mediaAssetId, item.caption, index * 10),
          );
        });
      }
      if (input.serviceIds !== undefined) {
        statements.push(
          env.DB.prepare("DELETE FROM project_services WHERE project_id = ?").bind(id),
        );
        input.serviceIds.forEach((serviceId) => {
          statements.push(
            env.DB.prepare(
              "INSERT INTO project_services (project_id, service_id) VALUES (?, ?)",
            ).bind(id, serviceId),
          );
        });
      }
      await env.DB.batch(statements);

      await writeAudit(env, {
        actor: user,
        action: "project.updated",
        entityType: "project",
        entityId: id,
        summary: `Updated project: ${merged.title}`,
        metadata: { status: merged.status },
      });
      const transition = existing.status !== nextStatus;
      if (transition && nextStatus === "published") {
        await writeAudit(env, {
          actor: user,
          action: "project.published",
          entityType: "project",
          entityId: id,
          summary: `Published project: ${merged.title}`,
        });
      } else if (transition && nextStatus === "draft") {
        await writeAudit(env, {
          actor: user,
          action: "project.unpublished",
          entityType: "project",
          entityId: id,
          summary: `Unpublished project: ${merged.title}`,
        });
      } else if (transition && nextStatus === "archived") {
        await writeAudit(env, {
          actor: user,
          action: "project.archived",
          entityType: "project",
          entityId: id,
          summary: `Archived project: ${merged.title}`,
        });
      }
      return dataResponse(await loadProjectDetail(env, id));
    },
  },
  {
    method: "DELETE",
    path: "/api/v1/admin/projects/:id",
    auth: "owner",
    handler: async ({ env, params, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const id = params.id!;
      const existing = await requireRow<ProjectRow>(
        env,
        "SELECT * FROM projects WHERE id = ?",
        id,
        "Project",
      );
      if (existing.status === "published") {
        throw new ApiError(
          409,
          "PUBLISHED_CONTENT",
          "Unpublish or archive this project before deleting it.",
        );
      }
      await env.DB.prepare("DELETE FROM projects WHERE id = ?").bind(id).run();
      await writeAudit(env, {
        actor: user,
        action: "project.deleted",
        entityType: "project",
        entityId: id,
        summary: `Deleted project: ${existing.title}`,
      });
      return dataResponse({ deleted: true });
    },
  },
  {
    method: "GET",
    path: "/api/v1/admin/project-categories",
    auth: "owner",
    handler: async ({ env }) => {
      const rows = await env.DB.prepare(
        "SELECT id, name, slug, sort_order FROM project_categories ORDER BY sort_order ASC, name ASC",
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
    method: "POST",
    path: "/api/v1/admin/project-categories",
    auth: "owner",
    handler: async ({ request, env, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const raw = await readJsonBody(request, 16 * 1024);
      const input = parseInput(categoryInputSchema, raw);
      const slug = input.slug ?? slugify(input.name);
      if (!slug) {
        throw validationError([{ path: ["slug"], message: "Enter a valid slug." }]);
      }
      await assertSlugAvailable(env, "project_categories", slug);
      await assertCategoryNameAvailable(env, "project_categories", input.name);
      const id = newId();
      const now = nowIso();
      await env.DB.prepare(
        "INSERT INTO project_categories (id, name, slug, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
      )
        .bind(id, input.name, slug, input.sortOrder ?? 0, now, now)
        .run();
      await writeAudit(env, {
        actor: user,
        action: "project_category.created",
        entityType: "project_category",
        entityId: id,
        summary: `Created project category: ${input.name}`,
      });
      return dataResponse(
        { id, name: input.name, slug, sortOrder: input.sortOrder ?? 0 },
        undefined,
        { status: 201 },
      );
    },
  },
  {
    method: "PATCH",
    path: "/api/v1/admin/project-categories/:id",
    auth: "owner",
    handler: async ({ request, env, params, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const id = params.id!;
      const existing = await requireRow<{
        id: string;
        name: string;
        slug: string;
        sort_order: number;
      }>(env, "SELECT * FROM project_categories WHERE id = ?", id, "Category");
      const raw = await readJsonBody(request, 16 * 1024);
      const input = parseInput(categoryInputSchema.partial(), raw);
      const slug = input.slug ?? existing.slug;
      if (input.slug !== undefined) {
        await assertSlugAvailable(env, "project_categories", slug, id);
      }
      if (input.name !== undefined) {
        await assertCategoryNameAvailable(env, "project_categories", input.name, id);
      }
      const name = input.name ?? existing.name;
      const sortOrder = input.sortOrder ?? existing.sort_order;
      await env.DB.prepare(
        "UPDATE project_categories SET name = ?, slug = ?, sort_order = ?, updated_at = ? WHERE id = ?",
      )
        .bind(name, slug, sortOrder, nowIso(), id)
        .run();
      await writeAudit(env, {
        actor: user,
        action: "project_category.updated",
        entityType: "project_category",
        entityId: id,
        summary: `Updated project category: ${name}`,
      });
      return dataResponse({ id, name, slug, sortOrder });
    },
  },
  {
    method: "DELETE",
    path: "/api/v1/admin/project-categories/:id",
    auth: "owner",
    handler: async ({ env, params, url, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const id = params.id!;
      const existing = await requireRow<{ id: string; name: string }>(
        env,
        "SELECT * FROM project_categories WHERE id = ?",
        id,
        "Category",
      );
      const usage = await env.DB.prepare(
        "SELECT COUNT(*) AS total FROM projects WHERE category_id = ?",
      )
        .bind(id)
        .first<{ total: number }>();
      if ((usage?.total ?? 0) > 0) {
        if (url.searchParams.get("force") !== "1") {
          throw new ApiError(
            409,
            "CATEGORY_IN_USE",
            "Projects still use this category. Reassign them or pass force=1.",
            { projects: usage?.total ?? 0 },
          );
        }
        await env.DB.prepare(
          "UPDATE projects SET category_id = NULL, updated_at = ? WHERE category_id = ?",
        )
          .bind(nowIso(), id)
          .run();
      }
      await env.DB.prepare("DELETE FROM project_categories WHERE id = ?").bind(id).run();
      await writeAudit(env, {
        actor: user,
        action: "project_category.deleted",
        entityType: "project_category",
        entityId: id,
        summary: `Deleted project category: ${existing.name}`,
      });
      return dataResponse({ deleted: true });
    },
  },
];

export { loadProjectDetail, PROJECT_SELECT };
