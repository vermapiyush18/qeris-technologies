"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Article } from "@company/shared";
import {
  ErrorNotice,
  LoadingState,
  PageHead,
  StatusBadge,
  useAdminQuery,
} from "@/components/admin/ui";
import { formatDate, resolveMediaUrl } from "@/lib/format";

export default function ArticleDraftPreviewPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const { data, loading, error, reload } = useAdminQuery<Article>(
    id ? `/admin/articles/${encodeURIComponent(id)}` : null,
  );

  if (loading && !data) {
    return (
      <>
        <PageHead title="Article preview" />
        <LoadingState label="Loading article preview…" />
      </>
    );
  }
  if (error || !data) {
    return (
      <>
        <PageHead title="Article preview" />
        <ErrorNotice message={error ?? "The article could not be loaded."} onRetry={reload} />
        <Link href="/admin/insights" className="text-link">
          Back to insights
        </Link>
      </>
    );
  }

  const article = data;

  return (
    <>
      <PageHead
        title={`Preview: ${article.title}`}
        description="Private draft preview using the public article layout. This page is not indexed."
        actions={
          <div className="admin-inline-actions">
            <StatusBadge status={article.status} />
            <Link
              href={`/admin/insights/${encodeURIComponent(article.id)}`}
              className="btn btn-secondary btn-sm"
            >
              Back to editor
            </Link>
          </div>
        }
      />
      <div className="notice notice-info">
        Preview of <strong>/insights/{article.slug}</strong>. Only the owner can open this
        page; unpublished content stays private.
      </div>
      <div className="container" style={{ paddingInline: 0 }}>
        <header className="article-hero">
          <div className="article-meta">
            {article.categoryName ? <span>{article.categoryName}</span> : null}
            <span>{article.authorName}</span>
            {article.publishedAt ? (
              <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>
            ) : null}
          </div>
          <h1>{article.title}</h1>
          <p className="lede">{article.summary}</p>
        </header>
        {article.coverUrl ? (
          <figure className="article-cover">
            <img
              src={resolveMediaUrl(article.coverUrl) ?? undefined}
              alt={article.coverAltText || article.title}
              width={1200}
              height={675}
            />
          </figure>
        ) : null}
        <article className="prose" style={{ paddingBottom: "clamp(2.5rem, 5vw, 4.5rem)" }}>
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
            {article.bodyMarkdown}
          </ReactMarkdown>
        </article>
      </div>
    </>
  );
}
