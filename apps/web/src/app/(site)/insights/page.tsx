import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { BrandMark } from "@/components/site/BrandMark";
import { loadArticles } from "@/lib/content";
import { getArticleCategories } from "@/lib/server-api";
import { buildPageMetadata } from "@/lib/seo";
import { formatDate, resolveMediaUrl } from "@/lib/format";

interface PageProps {
  searchParams: Promise<{ category?: string; q?: string; offset?: string }>;
}

const PAGE_SIZE = 10;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Insights",
    description:
      "Published articles on systems, data, software delivery and design.",
    path: "/insights",
  });
}

function buildQuery(params: Record<string, string | undefined>, updates: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  const merged = { ...params, ...updates };
  for (const [key, value] of Object.entries(merged)) {
    if (value) search.set(key, value);
  }
  const serialized = search.toString();
  return serialized ? `/insights?${serialized}` : "/insights";
}

export default async function InsightsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const category = params.category?.trim() || undefined;
  const q = params.q?.trim() || undefined;
  const offset = Math.max(0, Number.parseInt(params.offset ?? "0", 10) || 0);
  const [articles, categoriesResult] = await Promise.all([
    loadArticles({ category, q, limit: PAGE_SIZE, offset }),
    getArticleCategories(),
  ]);
  const categories = categoriesResult.ok ? categoriesResult.data : [];

  return (
    <>
      <div className="container">
        <div className="page-header" data-page="insights">
          <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Insights", path: "/insights" }]} />
          <div className="page-header-copy">
            <span className="instrument-label">Field notes</span>
            <h1 className="display page-title">Insights</h1>
            <p className="page-lede">
              Field notes on building and operating software systems: architecture,
              data, design and delivery.
            </p>
          </div>
          <ul className="page-facts" aria-label="Insights page overview">
            <li>Written by the team</li>
            <li>Long-form field notes</li>
            <li>Architecture, data and delivery</li>
          </ul>
        </div>
      </div>
      <section className="section-tight" aria-label="Articles">
        <div className="container">
          <form className="filter-bar" method="get" action="/insights" role="search" aria-label="Filter articles">
            <div className="form-field form-field-grow">
              <label htmlFor="insights-q">Search</label>
              <input
                id="insights-q"
                name="q"
                type="search"
                className="input"
                defaultValue={q ?? ""}
                placeholder="Title, summary or author"
              />
            </div>
            <div className="form-field">
              <label htmlFor="insights-category">Category</label>
              <select id="insights-category" name="category" className="select" defaultValue={category ?? ""}>
                <option value="">All categories</option>
                {categories.map((item) => (
                  <option key={item.id} value={item.slug}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-secondary">
              Apply filters
            </button>
            {category || q || offset > 0 ? (
              <Link href="/insights" className="btn btn-ghost">
                Clear filters
              </Link>
            ) : null}
          </form>

          {articles.state === "unavailable" ? (
            <div className="unavailable-state">
              <h2 className="section-title-sm">Insights are temporarily unavailable</h2>
              <p className="muted">The article index could not be loaded. Try again shortly.</p>
            </div>
          ) : articles.articles.length === 0 ? (
            <div className={`empty-state archive-empty${category || q ? "" : " archive-empty--pristine"}`}>
              <BrandMark className="empty-state-sigil" />
              <span className="instrument-label">
                {category || q ? "No matching notes" : "Insights archive · Awaiting publication"}
              </span>
              <h2 className="section-title-sm">
                {category || q ? "No articles match these filters" : "No published articles yet"}
              </h2>
              <p className="muted">
                {category || q
                  ? "Try a different category or search term."
                  : "Articles appear here as they are published. In the meantime, browse the ten capabilities or start a conversation about your project."}
              </p>
              <div className="archive-empty-actions">
                {category || q ? (
                  <Link href="/insights" className="text-link">
                    Clear filters
                  </Link>
                ) : (
                  <Link href="/services" className="text-link">
                    Browse services
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="article-list">
                {articles.articles.map((article) => (
                  <article className="article-card" key={article.id}>
                    {article.coverUrl ? (
                      <div className="article-card-cover">
                        <img
                          src={resolveMediaUrl(article.coverUrl) ?? undefined}
                          alt={article.coverAltText || article.title}
                          loading="lazy"
                          width={420}
                          height={262}
                        />
                      </div>
                    ) : null}
                    <div className="article-card-body">
                      <div className="article-meta">
                        {article.categoryName ? <span>{article.categoryName}</span> : null}
                        <span>{article.authorName}</span>
                        {article.publishedAt ? (
                          <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>
                        ) : null}
                      </div>
                      <h2>
                        <Link href={`/insights/${article.slug}`}>{article.title}</Link>
                      </h2>
                      <p className="body-copy">{article.summary}</p>
                      <div>
                        <Link href={`/insights/${article.slug}`} className="text-link">
                          Read article
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              {articles.total > PAGE_SIZE ? (
                <nav className="pagination" aria-label="Article pagination">
                  <span className="small muted">
                    Page {Math.floor(offset / PAGE_SIZE) + 1}
                  </span>
                  <div className="pagination-actions">
                    {offset > 0 ? (
                      <Link
                        href={buildQuery(params, { offset: String(Math.max(0, offset - PAGE_SIZE)) })}
                        className="btn btn-secondary btn-sm"
                      >
                        Previous page
                      </Link>
                    ) : null}
                    {offset + articles.articles.length < articles.total ? (
                      <Link
                        href={buildQuery(params, { offset: String(offset + PAGE_SIZE) })}
                        className="btn btn-secondary btn-sm"
                      >
                        Next page
                      </Link>
                    ) : null}
                  </div>
                </nav>
              ) : null}
            </>
          )}
        </div>
      </section>
    </>
  );
}
