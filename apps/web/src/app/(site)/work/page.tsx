import type { Metadata } from "next";
import Link from "next/link";
import { PROJECT_TYPES } from "@company/shared";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { BrandMark } from "@/components/site/BrandMark";
import { WorkCard } from "@/components/site/WorkCard";
import { loadProjects } from "@/lib/content";
import { getProjectCategories } from "@/lib/server-api";
import { buildPageMetadata } from "@/lib/seo";
import { projectTypeLabel } from "@/lib/format";

interface PageProps {
  searchParams: Promise<{ category?: string; type?: string; q?: string; offset?: string }>;
}

const PAGE_SIZE = 12;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Work",
    description:
      "Selected project write-ups with the problem, approach, technologies and outcomes. Internal demonstrations are labelled clearly.",
    path: "/work",
  });
}

function buildQuery(params: Record<string, string | undefined>, updates: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  const merged = { ...params, ...updates };
  for (const [key, value] of Object.entries(merged)) {
    if (value) search.set(key, value);
  }
  const serialized = search.toString();
  return serialized ? `/work?${serialized}` : "/work";
}

export default async function WorkPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const category = params.category?.trim() || undefined;
  const type = PROJECT_TYPES.includes(params.type as (typeof PROJECT_TYPES)[number])
    ? params.type
    : undefined;
  const q = params.q?.trim() || undefined;
  const offset = Math.max(0, Number.parseInt(params.offset ?? "0", 10) || 0);

  const [projects, categoriesResult] = await Promise.all([
    loadProjects({ category, type, q, limit: PAGE_SIZE, offset }),
    getProjectCategories(),
  ]);
  const categories = categoriesResult.ok ? categoriesResult.data : [];
  const pageNumber = Math.floor(offset / PAGE_SIZE) + 1;

  return (
    <>
      <div className="container">
        <div className="page-header" data-page="work">
          <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Work", path: "/work" }]} />
          <div className="page-header-copy">
            <span className="instrument-label">Project archive</span>
            <h1 className="display page-title">Work</h1>
            <p className="page-lede">
              Selected project write-ups: the problem, the approach and what was built.
              Internal demonstrations are labelled clearly and make no client or outcome
              claims.
            </p>
          </div>
          <ul className="page-facts" aria-label="Work archive overview">
            <li>Scope, approach and outcome</li>
            <li>Internal demos clearly labelled</li>
            <li>Every entry marked by type</li>
          </ul>
        </div>
      </div>
      <section className="section-tight" aria-label="Projects">
        <div className="container">
          <form className="filter-bar" method="get" action="/work" role="search" aria-label="Filter projects">
            <div className="form-field form-field-grow">
              <label htmlFor="work-q">Search</label>
              <input
                id="work-q"
                name="q"
                type="search"
                className="input"
                defaultValue={q ?? ""}
                placeholder="Title, description or technology"
              />
            </div>
            <div className="form-field">
              <label htmlFor="work-category">Category</label>
              <select id="work-category" name="category" className="select" defaultValue={category ?? ""}>
                <option value="">All categories</option>
                {categories.map((item) => (
                  <option key={item.id} value={item.slug}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="work-type">Project type</label>
              <select id="work-type" name="type" className="select" defaultValue={type ?? ""}>
                <option value="">All types</option>
                {PROJECT_TYPES.map((value) => (
                  <option key={value} value={value}>
                    {projectTypeLabel(value)}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-secondary">
              Apply filters
            </button>
            {category || type || q || offset > 0 ? (
              <Link href="/work" className="btn btn-ghost">
                Clear filters
              </Link>
            ) : null}
          </form>

          {projects.state === "unavailable" ? (
            <div className="unavailable-state">
              <h2 className="section-title-sm">Projects are temporarily unavailable</h2>
              <p className="muted">
                The project index could not be loaded. Try again shortly.
              </p>
              <Link href="/" className="text-link">
                Back to home
              </Link>
            </div>
          ) : projects.projects.length === 0 ? (
            <div className={`empty-state archive-empty${category || type || q ? "" : " archive-empty--pristine"}`}>
              <BrandMark className="empty-state-sigil" />
              <span className="instrument-label">
                {category || type || q ? "No matching records" : "Archive · Awaiting publication"}
              </span>
              <h2 className="section-title-sm">
                {category || type || q ? "No projects match these filters" : "No published projects yet"}
              </h2>
              <p className="muted">
                {category || type || q
                  ? "Try a different category, project type or search term."
                  : "Project write-ups appear here as they are published. Entries can include client work, personal projects or clearly labelled internal demonstrations."}
              </p>
              <div className="archive-empty-actions">
                {category || type || q ? (
                  <Link href="/work" className="text-link">
                    Clear filters
                  </Link>
                ) : (
                  <Link href="/contact" className="text-link">
                    Discuss a project
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <>
              <p className="archive-count" role="status">
                <span className="instrument-label">Index</span>
                Showing {offset + 1}–{Math.min(offset + projects.projects.length, projects.total)} of{" "}
                {projects.total} {projects.total === 1 ? "project" : "projects"}
              </p>
              <div className="work-grid">
                {projects.projects.map((project) => (
                  <WorkCard key={project.id} project={project} />
                ))}
              </div>
              {projects.total > PAGE_SIZE ? (
                <nav className="pagination" aria-label="Work pagination">
                  <span className="small muted">Page {pageNumber}</span>
                  <div className="pagination-actions">
                    {offset > 0 ? (
                      <Link
                        href={buildQuery(params, {
                          offset: String(Math.max(0, offset - PAGE_SIZE)),
                        })}
                        className="btn btn-secondary btn-sm"
                      >
                        Previous page
                      </Link>
                    ) : null}
                    {offset + projects.projects.length < projects.total ? (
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
