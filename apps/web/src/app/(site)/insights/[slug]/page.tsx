import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { JsonLd } from "@/components/site/JsonLd";
import { loadArticle } from "@/lib/content";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { formatDate, resolveMediaUrl } from "@/lib/format";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await loadArticle(slug);
  if (result.state !== "ok") {
    return buildPageMetadata({ title: "Article", path: `/insights/${slug}`, noIndex: true });
  }
  const article = result.article;
  return buildPageMetadata({
    title: article.seoTitle || article.title,
    absoluteTitle: Boolean(article.seoTitle),
    description: article.seoDescription || article.summary,
    path: `/insights/${article.slug}`,
    type: "article",
    publishedTime: article.publishedAt,
    modifiedTime: article.updatedAt,
  });
}

export default async function ArticleDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const result = await loadArticle(slug);
  if (result.state === "not_found") notFound();
  if (result.state === "unavailable") {
    return (
      <div className="container section">
        <div className="unavailable-state">
          <h1 className="section-title-sm">Article temporarily unavailable</h1>
          <p className="muted">The article could not be loaded. Try again shortly.</p>
          <Link href="/insights" className="text-link">
            Back to insights
          </Link>
        </div>
      </div>
    );
  }
  const article = result.article;
  const jsonLd = [
    buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Insights", path: "/insights" },
      { name: article.title, path: `/insights/${article.slug}` },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: article.title,
      description: article.summary,
      author: { "@type": "Person", name: article.authorName },
      datePublished: article.publishedAt ?? undefined,
      dateModified: article.updatedAt,
    },
  ];

  return (
    <>
      <JsonLd data={jsonLd} />
      <div className="container">
        <div className="detail-breadcrumb-row">
          <Breadcrumbs
            items={[
              { name: "Home", path: "/" },
              { name: "Insights", path: "/insights" },
              { name: article.title, path: `/insights/${article.slug}` },
            ]}
          />
        </div>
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

      {article.relatedArticles.length > 0 ? (
        <section className="section band-sunken" aria-labelledby="article-related">
          <div className="container">
            <div className="section-head">
              <h2 className="section-title" id="article-related">
                Related articles
              </h2>
            </div>
            <div className="article-list">
              {article.relatedArticles.map((related) => (
                <article className="article-card" key={related.id}>
                  <div className="article-card-body">
                    <div className="article-meta">
                      {related.categoryName ? <span>{related.categoryName}</span> : null}
                      <span>{related.authorName}</span>
                      {related.publishedAt ? <span>{formatDate(related.publishedAt)}</span> : null}
                    </div>
                    <h3>
                      <Link href={`/insights/${related.slug}`}>{related.title}</Link>
                    </h3>
                    <p className="body-copy">{related.summary}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="section">
        <div className="container">
          <div className="cta-band">
            <div>
              <h2>Have a question about this?</h2>
              <p>Send it through the enquiry form and choose the closest service.</p>
            </div>
            <Link href="/contact" className="btn btn-primary">
              Start an enquiry
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
