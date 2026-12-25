"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Article, ArticleCategory } from "@company/shared";
import { MediaField } from "./MediaPicker";
import {
  ConfirmDialog,
  ErrorNotice,
  LoadingState,
  PageHead,
  StatusBadge,
  fromDateTimeLocal,
  toDateTimeLocal,
  useAdminQuery,
} from "./ui";
import { FieldError, blankToNull, slugifyInput, useAdminSave } from "./forms";
import { formatDateTime } from "@/lib/format";

interface ArticleForm {
  title: string;
  slug: string;
  authorName: string;
  categoryId: string;
  coverMediaId: string;
  coverPreviewUrl: string;
  summary: string;
  bodyMarkdown: string;
  seoTitle: string;
  seoDescription: string;
  status: string;
  publishedAt: string;
}

function initialForm(article: Article | null): ArticleForm {
  if (!article) {
    return {
      title: "",
      slug: "",
      authorName: "",
      categoryId: "",
      coverMediaId: "",
      coverPreviewUrl: "",
      summary: "",
      bodyMarkdown: "",
      seoTitle: "",
      seoDescription: "",
      status: "draft",
      publishedAt: "",
    };
  }
  return {
    title: article.title,
    slug: article.slug,
    authorName: article.authorName,
    categoryId: article.categoryId ?? "",
    coverMediaId: article.coverMediaId ?? "",
    coverPreviewUrl: article.coverUrl ?? "",
    summary: article.summary,
    bodyMarkdown: article.bodyMarkdown,
    seoTitle: article.seoTitle,
    seoDescription: article.seoDescription,
    status: article.status,
    publishedAt: toDateTimeLocal(article.publishedAt),
  };
}

function MarkdownPreview({ markdown }: { markdown: string }) {
  const text = markdown.trim();
  if (!text) {
    return <p className="small muted">Nothing to preview yet. Write Markdown in the editor.</p>;
  }
  return (
    <div className="prose" style={{ padding: 0 }}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => {
            const safeHref = typeof href === "string" && /^https?:\/\//i.test(href) ? href : "#";
            const external = /^https?:\/\//i.test(safeHref);
            return (
              <a
                href={safeHref}
                {...(external ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}
              >
                {children}
              </a>
            );
          },
          img: ({ src, alt }) => {
            const safeSrc = typeof src === "string" && /^https?:\/\//i.test(src) ? src : "";
            if (!safeSrc) return null;
            return <img src={safeSrc} alt={alt ?? ""} loading="lazy" />;
          },
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

function ArticleFormFields({
  articleId,
  initial,
  categories,
}: {
  articleId: string | null;
  initial: Article | null;
  categories: ArticleCategory[];
}) {
  const router = useRouter();
  const { saving, error, fieldErrors, clear, save } = useAdminSave();
  const [form, setForm] = useState<ArticleForm>(() => initialForm(initial));
  const [preview, setPreview] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const set = <K extends keyof ArticleForm>(key: K, value: ArticleForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    clear();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);
    const payload = {
      title: form.title.trim(),
      slug: form.slug.trim(),
      authorName: form.authorName.trim(),
      categoryId: blankToNull(form.categoryId),
      coverMediaId: blankToNull(form.coverMediaId),
      summary: form.summary.trim(),
      bodyMarkdown: form.bodyMarkdown.trim(),
      seoTitle: form.seoTitle.trim(),
      seoDescription: form.seoDescription.trim(),
      status: form.status,
      publishedAt: fromDateTimeLocal(form.publishedAt),
    };
    const saved = articleId
      ? await save<Article>(`/admin/articles/${encodeURIComponent(articleId)}`, "PATCH", payload)
      : await save<Article>("/admin/articles", "POST", payload);
    if (!saved) return;
    if (!articleId) {
      router.replace(`/admin/insights/${saved.id}`);
      return;
    }
    setForm(initialForm(saved));
    setNotice("Article saved.");
  };

  return (
    <form className="admin-form" onSubmit={submit} noValidate>
      {error ? <ErrorNotice message={error} /> : null}
      {notice ? (
        <div className="notice notice-success" role="status">
          {notice}
        </div>
      ) : null}

      <section className="form-section" aria-labelledby="article-basics-title">
        <div className="form-section-head">
          <h2 id="article-basics-title">Basics</h2>
          <p>Title, URL, author, category and publication state.</p>
        </div>
        <div className="form-grid">
          <div className="form-field form-field-full">
            <label htmlFor="article-title">
              Title <span className="required-mark">*</span>
            </label>
            <input
              id="article-title"
              className="input"
              value={form.title}
              onChange={(event) => set("title", event.target.value)}
              maxLength={200}
              required
            />
            <FieldError message={fieldErrors.title} />
          </div>
          <div className="form-field">
            <label htmlFor="article-slug">
              Slug <span className="required-mark">*</span>
            </label>
            <div className="admin-inline-actions">
              <input
                id="article-slug"
                className="input"
                style={{ flex: "1 1 12rem" }}
                value={form.slug}
                onChange={(event) => set("slug", event.target.value)}
                maxLength={80}
                placeholder="lowercase-with-hyphens"
                required
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={!form.title.trim()}
                onClick={() => set("slug", slugifyInput(form.title))}
              >
                From title
              </button>
            </div>
            <p className="field-hint">Public URL: /insights/{form.slug || "…"}</p>
            <FieldError message={fieldErrors.slug} />
          </div>
          <div className="form-field">
            <label htmlFor="article-author">
              Author name <span className="required-mark">*</span>
            </label>
            <input
              id="article-author"
              className="input"
              value={form.authorName}
              onChange={(event) => set("authorName", event.target.value)}
              maxLength={120}
              required
            />
            <FieldError message={fieldErrors.authorName} />
          </div>
          <div className="form-field">
            <label htmlFor="article-category">Category</label>
            <select
              id="article-category"
              className="select"
              value={form.categoryId}
              onChange={(event) => set("categoryId", event.target.value)}
            >
              <option value="">No category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <FieldError message={fieldErrors.categoryId} />
          </div>
          <div className="form-field">
            <label htmlFor="article-status">Status</label>
            <select
              id="article-status"
              className="select"
              value={form.status}
              onChange={(event) => set("status", event.target.value)}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
            <FieldError message={fieldErrors.status} />
          </div>
          <div className="form-field">
            <label htmlFor="article-published-at">
              Publish date <span className="optional-mark">optional</span>
            </label>
            <input
              id="article-published-at"
              className="input"
              type="datetime-local"
              value={form.publishedAt}
              onChange={(event) => set("publishedAt", event.target.value)}
            />
            <FieldError message={fieldErrors.publishedAt} />
          </div>
          <div className="form-field form-field-full">
            <label htmlFor="article-summary">
              Summary <span className="required-mark">*</span>
            </label>
            <textarea
              id="article-summary"
              className="textarea textarea-sm"
              value={form.summary}
              onChange={(event) => set("summary", event.target.value)}
              maxLength={400}
              required
            />
            <p className="field-hint">10–400 characters, shown on cards and at the top of the article.</p>
            <FieldError message={fieldErrors.summary} />
          </div>
          <div className="form-field form-field-full">
            <MediaField
              idPrefix="article-cover"
              label="Cover image (optional)"
              mediaId={form.coverMediaId}
              previewUrl={form.coverPreviewUrl || null}
              onChange={(id, url) => {
                setForm((current) => ({
                  ...current,
                  coverMediaId: id,
                  coverPreviewUrl: url ?? "",
                }));
                clear();
              }}
            />
            <FieldError message={fieldErrors.coverMediaId} />
          </div>
        </div>
      </section>

      <section className="form-section" aria-labelledby="article-body-title">
        <div className="form-section-head">
          <h2 id="article-body-title">Body (Markdown)</h2>
          <p>Supports headings, lists, links, tables and images through Markdown and GFM.</p>
        </div>
        <div className="admin-inline-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-pressed={preview}
            onClick={() => setPreview((value) => !value)}
          >
            {preview ? "Back to editor" : "Preview"}
          </button>
        </div>
        {preview ? (
          <MarkdownPreview markdown={form.bodyMarkdown} />
        ) : (
          <div className="form-field">
            <label htmlFor="article-body">Article body</label>
            <textarea
              id="article-body"
              className="textarea"
              style={{ minHeight: "22rem" }}
              value={form.bodyMarkdown}
              onChange={(event) => set("bodyMarkdown", event.target.value)}
              required
            />
            <p className="field-hint">At least 20 characters. Raw HTML is not rendered.</p>
            <FieldError message={fieldErrors.bodyMarkdown} />
          </div>
        )}
      </section>

      <section className="form-section" aria-labelledby="article-seo-title">
        <div className="form-section-head">
          <h2 id="article-seo-title">SEO overrides</h2>
          <p>Optional. Blank values fall back to the title and summary.</p>
        </div>
        <div className="form-grid">
          <div className="form-field form-field-full">
            <label htmlFor="article-seo-title-field">SEO title</label>
            <input
              id="article-seo-title-field"
              className="input"
              value={form.seoTitle}
              onChange={(event) => set("seoTitle", event.target.value)}
              maxLength={160}
            />
            <FieldError message={fieldErrors.seoTitle} />
          </div>
          <div className="form-field form-field-full">
            <label htmlFor="article-seo-description">SEO description</label>
            <textarea
              id="article-seo-description"
              className="textarea textarea-sm"
              value={form.seoDescription}
              onChange={(event) => set("seoDescription", event.target.value)}
              maxLength={320}
            />
            <FieldError message={fieldErrors.seoDescription} />
          </div>
        </div>
      </section>

      <div className="editor-actions">
        <div className="admin-inline-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving…" : articleId ? "Save changes" : "Create article"}
          </button>
          <Link href="/admin/insights" className="btn btn-secondary">
            Cancel
          </Link>
          {articleId && initial?.status === "published" ? (
            <Link href={`/insights/${initial.slug}`} className="btn btn-ghost" target="_blank">
              View public page
            </Link>
          ) : null}
          {articleId && initial && initial.status !== "published" ? (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => setDeleteOpen(true)}
            >
              Delete article
            </button>
          ) : null}
        </div>
        <span className="small muted">
          {initial ? (
            <>
              <StatusBadge status={initial.status} /> Updated {formatDateTime(initial.updatedAt)}
            </>
          ) : (
            "New article · saved as draft unless you choose otherwise"
          )}
        </span>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this article?"
        confirmLabel="Delete article"
        danger
        onClose={() => setDeleteOpen(false)}
        onConfirm={async () => {
          if (!articleId) return;
          await save<{ deleted: boolean }>(
            `/admin/articles/${encodeURIComponent(articleId)}`,
            "DELETE",
            undefined,
            true,
          );
          router.push("/admin/insights");
        }}
      >
        The article is removed permanently. Published articles must be unpublished or archived first.
      </ConfirmDialog>
    </form>
  );
}

export function ArticleEditor({ articleId }: { articleId?: string }) {
  const articleQuery = useAdminQuery<Article>(
    articleId ? `/admin/articles/${encodeURIComponent(articleId)}` : null,
  );
  const categoriesQuery = useAdminQuery<ArticleCategory[]>("/admin/article-categories");

  if (articleId && articleQuery.loading && !articleQuery.data) {
    return (
      <>
        <PageHead title="Edit article" />
        <LoadingState label="Loading article…" />
      </>
    );
  }
  if (articleId && articleQuery.error && !articleQuery.data) {
    return (
      <>
        <PageHead title="Edit article" />
        <ErrorNotice message={articleQuery.error} onRetry={articleQuery.reload} />
        <Link href="/admin/insights" className="text-link">
          Back to insights
        </Link>
      </>
    );
  }
  if (categoriesQuery.error) {
    return (
      <>
        <PageHead title={articleId ? "Edit article" : "New article"} />
        <ErrorNotice
          message={categoriesQuery.error}
          onRetry={categoriesQuery.reload}
        />
        <Link href="/admin/insights" className="text-link">
          Back to insights
        </Link>
      </>
    );
  }
  const article = articleQuery.data ?? null;
  return (
    <>
      <PageHead
        title={article ? `Edit article: ${article.title}` : "New article"}
        description={
          article
            ? `Slug /insights/${article.slug}. Edit the article, cover, SEO overrides and publication state.`
            : "Write an insight article. Nothing is public until the status is set to Published."
        }
        actions={
          <>
            {article ? (
              <Link
                href={`/admin/insights/${encodeURIComponent(article.id)}/preview`}
                className="btn btn-secondary btn-sm"
              >
                Preview draft
              </Link>
            ) : null}
            <Link href="/admin/insights" className="btn btn-secondary btn-sm">
              Back to insights
            </Link>
          </>
        }
      />
      <ArticleFormFields
        key={article?.id ?? "new"}
        articleId={articleId ?? null}
        initial={article}
        categories={categoriesQuery.data ?? []}
      />
    </>
  );
}
