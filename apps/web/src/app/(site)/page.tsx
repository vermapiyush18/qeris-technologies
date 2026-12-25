import type { Metadata } from "next";
import Link from "next/link";
import { loadArticles, loadProjects, loadServices, loadSettings } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";
import { formatDate, resolveMediaUrl } from "@/lib/format";
import { getTeam } from "@/lib/server-api";
import { AtelierHero } from "@/components/home/AtelierHero";
import {
  BrandManifesto,
  CapabilitiesSection,
  CompanyChamber,
  ConnectionFinale,
  ExpertiseSection,
  ProcessSequence,
  WorkShowcase,
} from "@/components/home/sections";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await loadSettings();
  const configured = settings.seo.defaultTitle && !settings.seo.defaultTitle.includes("[COMPANY_NAME]");
  return buildPageMetadata({
    title: configured
      ? settings.seo.defaultTitle
      : "QERIS Technologies — Precision in motion.",
    absoluteTitle: true,
    description:
      settings.seo.defaultDescription ||
      "QERIS Technologies is an independent digital technology company. We design and build intelligent digital experiences, products and technology that move businesses forward.",
    path: "/",
  });
}

export default async function HomePage() {
  const [services, work, articles, teamResult] = await Promise.all([
    loadServices(),
    loadProjects({ limit: 4 }),
    loadArticles({ limit: 3 }),
    getTeam(),
  ]);
  const projects = work.state === "ok" ? work.projects : [];
  const team = teamResult.ok ? teamResult.data : [];

  return (
    <>
      <AtelierHero />
      <BrandManifesto />
      <CapabilitiesSection services={services} />
      <WorkShowcase projects={projects} />
      <ProcessSequence />
      <ExpertiseSection />
      <CompanyChamber teamCount={team.length} />

      {articles.state === "ok" && articles.articles.length > 0 ? (
        <section className="section home-insights" aria-labelledby="home-insights-title">
          <div className="container">
            <div className="section-intro section-intro--split">
              <div>
                <span className="eyebrow">
                  <span className="eyebrow-mark" aria-hidden="true" />
                  Insights
                </span>
                <h2 className="section-title" id="home-insights-title">
                  Notes on intelligent
                  <br />
                  <em>systems.</em>
                </h2>
              </div>
              <div className="section-intro-aside">
                <p>Field notes from the studio on building and operating software.</p>
                <Link href="/insights" className="text-link text-link--arrow">
                  View all insights
                  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M2 8h11M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                </Link>
              </div>
            </div>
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
                      {article.publishedAt ? <span>{formatDate(article.publishedAt)}</span> : null}
                    </div>
                    <h3>
                      <Link href={`/insights/${article.slug}`}>{article.title}</Link>
                    </h3>
                    <p className="body-copy">{article.summary}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <ConnectionFinale />
    </>
  );
}
