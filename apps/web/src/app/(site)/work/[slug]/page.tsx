import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { JsonLd } from "@/components/site/JsonLd";
import { loadProject } from "@/lib/content";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { formatDate, isInternalDemo, projectTypeLabel, resolveMediaUrl } from "@/lib/format";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await loadProject(slug);
  if (result.state !== "ok") {
    return buildPageMetadata({ title: "Project", path: `/work/${slug}`, noIndex: true });
  }
  const project = result.project;
  return buildPageMetadata({
    title: project.seoTitle || project.title,
    absoluteTitle: Boolean(project.seoTitle),
    description: project.seoDescription || project.shortDescription,
    path: `/work/${project.slug}`,
    publishedTime: project.publishedAt,
    modifiedTime: project.updatedAt,
  });
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const result = await loadProject(slug);
  if (result.state === "not_found") notFound();
  if (result.state === "unavailable") {
    return (
      <div className="container section">
        <div className="unavailable-state">
          <h1 className="section-title-sm">Project temporarily unavailable</h1>
          <p className="muted">The project write-up could not be loaded. Try again shortly.</p>
          <Link href="/work" className="text-link">
            Back to work
          </Link>
        </div>
      </div>
    );
  }
  const project = result.project;
  const demo = isInternalDemo(project.projectType);
  const jsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Work", path: "/work" },
    { name: project.title, path: `/work/${project.slug}` },
  ]);

  const textSections = [
    { id: "overview", title: "Overview", body: project.overview },
    { id: "problem", title: "Problem", body: project.problem },
    { id: "solution", title: "Solution", body: project.solution },
    { id: "approach", title: "Approach", body: project.approach },
    { id: "challenges", title: "Challenges", body: project.challenges },
  ].filter((section) => section.body.trim().length > 0);

  return (
    <>
      <JsonLd data={jsonLd} />
      <div className="container">
        <div className="detail-breadcrumb-row">
          <Breadcrumbs
            items={[
              { name: "Home", path: "/" },
              { name: "Work", path: "/work" },
              { name: project.title, path: `/work/${project.slug}` },
            ]}
          />
        </div>
        <header className="case-study-header" data-demo={demo ? "true" : "false"}>
          <span className="instrument-label">
            {demo ? "Internal demonstration dossier" : "Project dossier"}
          </span>
          <div className="case-meta">
            {project.categoryName ? <span>{project.categoryName}</span> : null}
            <span className={`type-label${demo ? " type-label-demo" : ""}`}>
              {projectTypeLabel(project.projectType)}
            </span>
            {project.publishedAt ? <time dateTime={project.publishedAt}>{formatDate(project.publishedAt)}</time> : null}
          </div>
          <h1 className="display page-title">{project.title}</h1>
          <p className="page-lede">{project.shortDescription}</p>
          {demo ? (
            <div className="notice demo-disclosure" role="note">
              <strong>Internal demo.</strong> This project is an internal demonstration
              built for this website. It contains no client work, client claims or
              performance results.
            </div>
          ) : null}
          {project.liveUrl || project.repoUrl || project.videoUrl ? (
            <div className="link-row case-links">
              {project.liveUrl ? (
                <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                  Visit live project
                </a>
              ) : null}
              {project.repoUrl ? (
                <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                  View repository
                </a>
              ) : null}
              {project.videoUrl ? (
                <a href={project.videoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                  Watch video
                </a>
              ) : null}
            </div>
          ) : null}
        </header>
        {project.coverUrl ? (
          <figure className="case-cover">
            <img
              src={resolveMediaUrl(project.coverUrl) ?? undefined}
              alt={project.coverAltText || project.title}
              width={1200}
              height={675}
            />
          </figure>
        ) : null}
      </div>

      <div className="container dossier case-dossier">
        {textSections.map((section) => (
          <section className="content-section" aria-labelledby={`case-${section.id}`} key={section.id}>
            <h2 id={`case-${section.id}`}>{section.title}</h2>
            <div className="content-body">
              <p className="body-copy dossier-intro" style={{ whiteSpace: "pre-line" }}>
                {section.body}
              </p>
            </div>
          </section>
        ))}

        {project.features.length > 0 || project.outcomes.length > 0 ? (
          <section className="content-section" aria-labelledby="case-scope">
            <h2 id="case-scope">Scope and results</h2>
            <div className="content-body case-scope-grid">
              {project.features.length > 0 ? (
                <div className="case-scope-block">
                  <span className="instrument-label">What was built</span>
                  <ul>
                    {project.features.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {project.outcomes.length > 0 ? (
                <div className="case-scope-block">
                  <span className="instrument-label">Recorded outcomes</span>
                  <ul>
                    {project.outcomes.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {project.technologies.length > 0 ? (
          <section className="content-section" aria-labelledby="case-tech">
            <h2 id="case-tech">Technologies</h2>
            <div className="content-body">
              <ul className="tag-list" aria-label="Technologies">
                {project.technologies.map((tech) => (
                  <li className="tag" key={tech}>
                    {tech}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}

        {project.gallery.length > 0 ? (
          <section className="content-section" aria-labelledby="case-gallery">
            <h2 id="case-gallery">Gallery</h2>
            <div className="content-body">
              <div className="case-gallery">
                {project.gallery.map((item) => (
                  <figure key={item.id}>
                    <img
                      src={resolveMediaUrl(item.url) ?? undefined}
                      alt={item.altText || item.caption || project.title}
                      loading="lazy"
                      width={item.width ?? 800}
                      height={item.height ?? 500}
                    />
                    {item.caption ? <figcaption>{item.caption}</figcaption> : null}
                  </figure>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {project.linkedServices.length > 0 ? (
          <section className="content-section" aria-labelledby="case-services">
            <h2 id="case-services">Services used</h2>
            <div className="content-body">
              <ul className="service-chip-list">
                {project.linkedServices.map((service) => (
                  <li key={service.id}>
                    <Link href={`/services/${service.slug}`} className="service-chip">
                      {service.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}
      </div>

      <section className="section">
        <div className="container">
          <div className="cta-band">
            <div>
              <h2>Have a similar problem?</h2>
              <p>Describe the task and constraints in the enquiry form. Reference links are optional.</p>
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
