"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import type { ProjectDetail } from "@company/shared";
import {
  ErrorNotice,
  LoadingState,
  PageHead,
  StatusBadge,
  useAdminQuery,
} from "@/components/admin/ui";
import { formatDate, isInternalDemo, projectTypeLabel, resolveMediaUrl } from "@/lib/format";

export default function ProjectDraftPreviewPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const { data, loading, error, reload } = useAdminQuery<ProjectDetail>(
    id ? `/admin/projects/${encodeURIComponent(id)}` : null,
  );

  if (loading && !data) {
    return (
      <>
        <PageHead title="Project preview" />
        <LoadingState label="Loading project preview…" />
      </>
    );
  }
  if (error || !data) {
    return (
      <>
        <PageHead title="Project preview" />
        <ErrorNotice
          message={error ?? "The project could not be loaded."}
          onRetry={reload}
        />
        <Link href="/admin/projects" className="text-link">
          Back to projects
        </Link>
      </>
    );
  }

  const project = data;
  const demo = isInternalDemo(project.projectType);
  const textSections = [
    { id: "overview", title: "Overview", body: project.overview },
    { id: "problem", title: "Problem", body: project.problem },
    { id: "solution", title: "Solution", body: project.solution },
    { id: "approach", title: "Approach", body: project.approach },
    { id: "challenges", title: "Challenges", body: project.challenges },
  ].filter((section) => section.body.trim().length > 0);

  return (
    <>
      <PageHead
        title={`Preview: ${project.title}`}
        description="Private draft preview using the public case-study layout. This page is not indexed."
        actions={
          <div className="admin-inline-actions">
            <StatusBadge status={project.status} />
            <Link
              href={`/admin/projects/${encodeURIComponent(project.id)}`}
              className="btn btn-secondary btn-sm"
            >
              Back to editor
            </Link>
          </div>
        }
      />
      <div className="notice notice-info">
        Preview of <strong>/work/{project.slug}</strong>. Only the owner can open this page;
        unpublished content stays private.
      </div>
      <div className="container" style={{ paddingInline: 0 }}>
        <header className="case-study-header">
          <div className="case-meta">
            {project.categoryName ? <span>{project.categoryName}</span> : null}
            <span className={`type-label${demo ? " type-label-demo" : ""}`}>
              {projectTypeLabel(project.projectType)}
            </span>
            {project.publishedAt ? (
              <time dateTime={project.publishedAt}>{formatDate(project.publishedAt)}</time>
            ) : null}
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
        {textSections.map((section) => (
          <section className="content-section" key={section.id}>
            <h2>{section.title}</h2>
            <div className="content-body">
              <p className="body-copy" style={{ whiteSpace: "pre-line" }}>
                {section.body}
              </p>
            </div>
          </section>
        ))}
        {project.features.length > 0 || project.outcomes.length > 0 ? (
          <section className="content-section">
            <h2>Scope and results</h2>
            <div className="content-body">
              {project.features.length > 0 ? (
                <div className="stack stack-sm">
                  <h3 className="form-label">What was built</h3>
                  <ul>
                    {project.features.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {project.outcomes.length > 0 ? (
                <div className="stack stack-sm">
                  <h3 className="form-label">Recorded outcomes</h3>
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
          <section className="content-section">
            <h2>Technologies</h2>
            <div className="content-body">
              <ul className="tag-list">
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
          <section className="content-section">
            <h2>Gallery</h2>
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
          <section className="content-section">
            <h2>Services used</h2>
            <div className="content-body">
              <ul className="tag-list">
                {project.linkedServices.map((service) => (
                  <li key={service.id}>{service.name}</li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}
