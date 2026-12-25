import Link from "next/link";
import type { ProjectSummary } from "@company/shared";
import { formatDate, isInternalDemo, projectTypeLabel, resolveMediaUrl } from "@/lib/format";
import { BrandMark } from "@/components/site/BrandMark";

/**
 * Work archive card. When a project has no uploaded cover, a deterministic
 * machined blueprint plate is drawn instead (never a fake screenshot).
 */
export function WorkCard({ project }: { project: ProjectSummary }) {
  const cover = resolveMediaUrl(project.coverUrl);
  const demo = isInternalDemo(project.projectType);

  return (
    <article className="work-card" data-type={project.projectType}>
      <div className="work-card-media">
        {cover ? (
          <div className="work-card-cover">
            <img
              src={cover}
              alt={project.coverAltText || project.title}
              loading="lazy"
              width={640}
              height={400}
            />
          </div>
        ) : (
          <div className="work-card-blueprint" aria-hidden="true">
            <span className="work-card-blueprint-grid" />
            <BrandMark className="work-card-sigil" />
            <span className="work-card-blueprint-label">
              {demo ? "Internal demonstration · no client claims" : "Project record"}
            </span>
            <span className="work-card-blueprint-coords">
              Dossier / {String(project.id).slice(-6).toUpperCase()}
            </span>
          </div>
        )}
        <span className="work-card-frame" aria-hidden="true" />
      </div>
      <div className="work-card-body">
        <div className="work-card-meta">
          {project.categoryName ? <span className="work-card-category">{project.categoryName}</span> : null}
          <span className={`type-label${demo ? " type-label-demo" : ""}`}>
            {projectTypeLabel(project.projectType)}
          </span>
          {project.publishedAt ? <span>{formatDate(project.publishedAt)}</span> : null}
        </div>
        <h2 className="work-card-title">
          <Link href={`/work/${project.slug}`}>{project.title}</Link>
        </h2>
        <p className="work-card-summary">{project.shortDescription}</p>
        {project.technologies.length > 0 ? (
          <ul className="tag-list" aria-label="Technologies">
            {project.technologies.slice(0, 5).map((tech) => (
              <li className="tag" key={tech}>
                {tech}
              </li>
            ))}
          </ul>
        ) : null}
        <span className="work-card-action" aria-hidden="true">
          <span>Open case dossier</span>
          <svg viewBox="0 0 16 16" fill="none" className="work-card-arrow">
            <path d="M2 8H13M9 4L13 8L9 12" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </span>
      </div>
    </article>
  );
}
