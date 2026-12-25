import {
  adminListQuerySchema,
  articleInputSchema,
  articleUpdateSchema,
  categoryInputSchema,
  type ArticleSummary,
} from "@company/shared";
import type { Env, UserRow } from "../../env.js";
import { ApiError, dataResponse, validationError } from "../../http/errors.js";
import { parseQuery, readJsonBody } from "../../http/request.js";
import type { RouteDefinition } from "../../router.js";
import { writeAudit } from "../../services/audit.js";
import {
  mapArticle,
  mapArticleSummary,
  type ArticleRow,
} from "../../services/mappers.js";
import { containsText, newId, nowIso, slugify } from "../../services/utils.js";
import {
  assertCategoryNameAvailable,
  assertReferenceExists,
  assertSlugAvailable,
  nullableId,
  parseInput,
  requireRow,
} from "./helpers.js";

const ARTICLE_SELECT = `SELECT a.*, c.name AS category_name, m.object_key AS cover_object_key, m.alt_text AS cover_alt_text
  FROM articles a
  LEFT JOIN article_categories c ON c.id = a.category_id
  LEFT JOIN media_assets m ON m.id = a.cover_media_id`;

async function loadArticle(env: Env, id: string): Promise<ArticleRow> {
  return requireRow<ArticleRow>(env, `${ARTICLE_SELECT} WHERE a.id = ?`, id, "Article");
}

async function relatedFor(env: Env, row: ArticleRow): Promise<ArticleSummary[]> {
  const rows = await env.DB.prepare(
    `${ARTICLE_SELECT}
     WHERE a.status = 'published' AND a.id != ? AND (? IS NULL OR a.category_id = ?)
     ORDER BY a.published_at DESC, a.created_at DESC LIMIT 3`,
  )
    .bind(row.id, row.category_id, row.category_id)
    .all<ArticleRow>();
  return rows.results.map((item) => mapArticleSummary(item, env));
}

async function saveArticle(
  env: Env,
  actor: UserRow,
  existing: ArticleRow | null,
  input: Partial<{
    title: string;
    slug: string;
    authorName: string;
    authorUserId: string | null;
    categoryId: string | null;
    coverMediaId: string | null;
    summary: string;
    bodyMarkdown: string;
    seoTitle: string;
    seoDescription: string;
    status: string;
    publishedAt: string | null;
  }>,
): Promise<ArticleRow> {
  if (input.slug !== undefined) {
    await assertSlugAvailable(env, "articles", input.slug, existing?.id);
  }
  const nextCategoryId =
    input.categoryId !== undefined ? nullableId(input.categoryId) : (existing?.category_id ?? null);
  const nextCoverId =
    input.coverMediaId !== undefined ? nullableId(input.coverMediaId) : (existing?.cover_media_id ?? null);
  if (input.categoryId !== undefined) {
    await assertReferenceExists(env, "article_categories", nextCategoryId, "categoryId", "Category");
  }
  if (input.coverMediaId !== undefined) {
    await assertReferenceExists(env, "media_assets", nextCoverId, "coverMediaId", "Cover media");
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
      `INSERT INTO articles
       (id, title, slug, author_name, author_user_id, category_id, cover_media_id, summary, body_markdown,
        seo_title, seo_description, status, published_at, created_at, updated_at, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        id,
        input.title!,
        input.slug!,
        input.authorName!,
        nullableId(input.authorUserId),
        nextCategoryId,
        nextCoverId,
        input.summary!,
        input.bodyMarkdown!,
        input.seoTitle ?? "",
        input.seoDescription ?? "",
        nextStatus,
        publishedAt,
        now,
        now,
        actor.id,
        actor.id,
      )
      .run();
    await writeAudit(env, {
      actor,
      action: "article.created",
      entityType: "article",
      entityId: id,
      summary: `Created article: ${input.title}`,
      metadata: { status: nextStatus },
    });
    return loadArticle(env, id);
  }

  const merged = {
    title: input.title ?? existing.title,
    slug: input.slug ?? existing.slug,
    authorName: input.authorName ?? existing.author_name,
    authorUserId:
      input.authorUserId !== undefined ? nullableId(input.authorUserId) : existing.author_user_id,
    categoryId: nextCategoryId,
    coverMediaId: nextCoverId,
    summary: input.summary ?? existing.summary,
    bodyMarkdown: input.bodyMarkdown ?? existing.body_markdown,
    seoTitle: input.seoTitle ?? existing.seo_title,
    seoDescription: input.seoDescription ?? existing.seo_description,
    status: nextStatus,
    publishedAt,
  };
  await env.DB.prepare(
    `UPDATE articles SET title = ?, slug = ?, author_name = ?, author_user_id = ?, category_id = ?,
      cover_media_id = ?, summary = ?, body_markdown = ?, seo_title = ?, seo_description = ?, status = ?,
      published_at = ?, updated_at = ?, updated_by = ? WHERE id = ?`,
  )
    .bind(
      merged.title,
      merged.slug,
      merged.authorName,
      merged.authorUserId,
      merged.categoryId,
      merged.coverMediaId,
      merged.summary,
      merged.bodyMarkdown,
      merged.seoTitle,
      merged.seoDescription,
      merged.status,
      merged.publishedAt,
      now,
      actor.id,
      existing.id,
    )
    .run();
  await writeAudit(env, {
    actor,
    action: "article.updated",
    entityType: "article",
    entityId: existing.id,
    summary: `Updated article: ${merged.title}`,
    metadata: { status: merged.status },
  });
  if (existing.status !== nextStatus) {
    await writeAudit(env, {
      actor,
      action:
        nextStatus === "published"
          ? "article.published"
          : nextStatus === "draft"
            ? "article.unpublished"
            : "article.archived",
      entityType: "article",
      entityId: existing.id,
      summary: `Changed article status to ${nextStatus}: ${merged.title}`,
    });
  }
  return loadArticle(env, existing.id);
}

export const insightAdminRoutes: RouteDefinition[] = [
  {
    method: "GET",
    path: "/api/v1/admin/articles",
    auth: "owner",
    handler: async ({ env, url }) => {
      const query = parseQuery(url, adminListQuerySchema);
      const where: string[] = [];
      const binds: unknown[] = [];
      if (query.status) {
        where.push("a.status = ?");
        binds.push(query.status);
      }
      if (query.q) {
        where.push(
          `(${containsText("a.title")} OR ${containsText("a.summary")} OR ${containsText("a.author_name")} OR ${containsText("a.slug")})`,
        );
        binds.push(query.q, query.q, query.q, query.q);
      }
      const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const totalRow = await env.DB.prepare(
        `SELECT COUNT(*) AS total FROM articles a ${whereSql}`,
      )
        .bind(...binds)
        .first<{ total: number }>();
      const rows = await env.DB.prepare(
        `${ARTICLE_SELECT} ${whereSql} ORDER BY a.updated_at DESC, a.created_at DESC LIMIT ? OFFSET ?`,
      )
        .bind(...binds, query.limit, query.offset)
        .all<ArticleRow>();
      return dataResponse(rows.results.map((row) => mapArticleSummary(row, env)), {
        total: totalRow?.total ?? 0,
        limit: query.limit,
        offset: query.offset,
      });
    },
  },
  {
    method: "POST",
    path: "/api/v1/admin/articles",
    auth: "owner",
    handler: async ({ request, env, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const raw = await readJsonBody(request, 256 * 1024);
      const input = parseInput(articleInputSchema, raw);
      const row = await saveArticle(env, user, null, input);
      return dataResponse(
        mapArticle(row, env, await relatedFor(env, row)),
        undefined,
        { status: 201 },
      );
    },
  },
  {
    method: "GET",
    path: "/api/v1/admin/articles/:id",
    auth: "owner",
    handler: async ({ env, params }) => {
      const row = await loadArticle(env, params.id!);
      return dataResponse(mapArticle(row, env, await relatedFor(env, row)));
    },
  },
  {
    method: "PATCH",
    path: "/api/v1/admin/articles/:id",
    auth: "owner",
    handler: async ({ request, env, params, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const existing = await loadArticle(env, params.id!);
      const raw = await readJsonBody(request, 256 * 1024);
      const input = parseInput(articleUpdateSchema, raw);
      const row = await saveArticle(env, user, existing, input);
      return dataResponse(mapArticle(row, env, await relatedFor(env, row)));
    },
  },
  {
    method: "DELETE",
    path: "/api/v1/admin/articles/:id",
    auth: "owner",
    handler: async ({ env, params, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const existing = await loadArticle(env, params.id!);
      if (existing.status === "published") {
        throw new ApiError(
          409,
          "PUBLISHED_CONTENT",
          "Unpublish or archive this article before deleting it.",
        );
      }
      await env.DB.prepare("DELETE FROM articles WHERE id = ?").bind(existing.id).run();
      await writeAudit(env, {
        actor: user,
        action: "article.deleted",
        entityType: "article",
        entityId: existing.id,
        summary: `Deleted article: ${existing.title}`,
      });
      return dataResponse({ deleted: true });
    },
  },
  {
    method: "GET",
    path: "/api/v1/admin/article-categories",
    auth: "owner",
    handler: async ({ env }) => {
      const rows = await env.DB.prepare(
        "SELECT id, name, slug, sort_order FROM article_categories ORDER BY sort_order ASC, name ASC",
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
    path: "/api/v1/admin/article-categories",
    auth: "owner",
    handler: async ({ request, env, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const raw = await readJsonBody(request, 16 * 1024);
      const input = parseInput(categoryInputSchema, raw);
      const slug = input.slug ?? slugify(input.name);
      if (!slug) throw validationError([{ path: ["slug"], message: "Enter a valid slug." }]);
      await assertSlugAvailable(env, "article_categories", slug);
      await assertCategoryNameAvailable(env, "article_categories", input.name);
      const id = newId();
      const now = nowIso();
      await env.DB.prepare(
        "INSERT INTO article_categories (id, name, slug, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
      )
        .bind(id, input.name, slug, input.sortOrder ?? 0, now, now)
        .run();
      await writeAudit(env, {
        actor: user,
        action: "article_category.created",
        entityType: "article_category",
        entityId: id,
        summary: `Created article category: ${input.name}`,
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
    path: "/api/v1/admin/article-categories/:id",
    auth: "owner",
    handler: async ({ request, env, params, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const id = params.id!;
      const existing = await requireRow<{ id: string; name: string; slug: string; sort_order: number }>(
        env,
        "SELECT * FROM article_categories WHERE id = ?",
        id,
        "Category",
      );
      const raw = await readJsonBody(request, 16 * 1024);
      const input = parseInput(categoryInputSchema.partial(), raw);
      const slug = input.slug ?? existing.slug;
      if (input.slug !== undefined) {
        await assertSlugAvailable(env, "article_categories", slug, id);
      }
      if (input.name !== undefined) {
        await assertCategoryNameAvailable(env, "article_categories", input.name, id);
      }
      const name = input.name ?? existing.name;
      const sortOrder = input.sortOrder ?? existing.sort_order;
      await env.DB.prepare(
        "UPDATE article_categories SET name = ?, slug = ?, sort_order = ?, updated_at = ? WHERE id = ?",
      )
        .bind(name, slug, sortOrder, nowIso(), id)
        .run();
      await writeAudit(env, {
        actor: user,
        action: "article_category.updated",
        entityType: "article_category",
        entityId: id,
        summary: `Updated article category: ${name}`,
      });
      return dataResponse({ id, name, slug, sortOrder });
    },
  },
  {
    method: "DELETE",
    path: "/api/v1/admin/article-categories/:id",
    auth: "owner",
    handler: async ({ env, params, url, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const id = params.id!;
      const existing = await requireRow<{ id: string; name: string }>(
        env,
        "SELECT * FROM article_categories WHERE id = ?",
        id,
        "Category",
      );
      const usage = await env.DB.prepare(
        "SELECT COUNT(*) AS total FROM articles WHERE category_id = ?",
      )
        .bind(id)
        .first<{ total: number }>();
      if ((usage?.total ?? 0) > 0) {
        if (url.searchParams.get("force") !== "1") {
          throw new ApiError(
            409,
            "CATEGORY_IN_USE",
            "Articles still use this category. Reassign them or pass force=1.",
            { articles: usage?.total ?? 0 },
          );
        }
        await env.DB.prepare(
          "UPDATE articles SET category_id = NULL, updated_at = ? WHERE category_id = ?",
        )
          .bind(nowIso(), id)
          .run();
      }
      await env.DB.prepare("DELETE FROM article_categories WHERE id = ?").bind(id).run();
      await writeAudit(env, {
        actor: user,
        action: "article_category.deleted",
        entityType: "article_category",
        entityId: id,
        summary: `Deleted article category: ${existing.name}`,
      });
      return dataResponse({ deleted: true });
    },
  },
];
