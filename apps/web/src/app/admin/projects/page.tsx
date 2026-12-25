"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CONTENT_STATUSES, type ProjectSummary } from "@company/shared";
import { CategoryManager } from "@/components/admin/CategoryManager";
import {
  EmptyState,
  ErrorNotice,
  LoadingState,
  PageHead,
  Pagination,
  StatusBadge,
  useAdminQuery,
} from "@/components/admin/ui";
import { formatDate, projectTypeLabel, statusLabel } from "@/lib/format";

export default function AdminProjectsPage() {
  const [status, setStatus] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [showCategories, setShowCategories] = useState(false);

  const path = useMemo(() => {
    const params = new URLSearchParams();
    params.set("limit", "20");
    params.set("offset", String(offset));
    if (status) params.set("status", status);
    if (search) params.set("q", search);
    return `/admin/projects?${params.toString()}`;
  }, [status, search, offset]);

  const { data, meta, loading, error, reload } = useAdminQuery<ProjectSummary[]>(path);
  const filtered = status !== "" || search !== "";

  return (
    <>
      <PageHead
        title="Projects"
        description="Case studies shown on the public work pages. Drafts stay private; published items can be previewed on the live site."
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-expanded={showCategories}
              onClick={() => setShowCategories((value) => !value)}
            >
              {showCategories ? "Hide categories" : "Manage categories"}
            </button>
            <Link href="/admin/projects/new" className="btn btn-primary btn-sm">
              New project
            </Link>
          </>
        }
      />

      <form
        className="filter-bar"
        role="search"
        aria-label="Filter projects"
        onSubmit={(event) => {
          event.preventDefault();
          setOffset(0);
          setSearch(searchInput.trim());
        }}
      >
        <div className="form-field form-field-grow">
          <label htmlFor="projects-search">Search</label>
          <input
            id="projects-search"
            type="search"
            className="input"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Title, description or slug"
          />
        </div>
        <div className="form-field">
          <label htmlFor="projects-status">Status</label>
          <select
            id="projects-status"
            className="select"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setOffset(0);
            }}
          >
            <option value="">All statuses</option>
            {CONTENT_STATUSES.map((value) => (
              <option key={value} value={value}>
                {statusLabel(value)}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-secondary">
          Apply
        </button>
        {filtered ? (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setStatus("");
              setSearchInput("");
              setSearch("");
              setOffset(0);
            }}
          >
            Clear
          </button>
        ) : null}
      </form>

      {showCategories ? (
        <CategoryManager
          endpoint="/admin/project-categories"
          singularLabel="Project"
          usageNoun="projects"
          onChanged={reload}
        />
      ) : null}

      {error ? <ErrorNotice message={error} onRetry={reload} /> : null}
      {loading && !data ? <LoadingState label="Loading projects…" /> : null}
      {data && data.length === 0 && !loading ? (
        <EmptyState title={filtered ? "No projects match this view" : "No projects yet"}>
          {filtered
            ? "Try a different search term or status filter."
            : "Create the first case study. Only add real work or clearly labelled demonstrations."}
        </EmptyState>
      ) : null}
      {data && data.length > 0 ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Project</th>
                <th scope="col">Type</th>
                <th scope="col">Category</th>
                <th scope="col">Status</th>
                <th scope="col">Featured</th>
                <th scope="col">Sort</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((project) => (
                <tr key={project.id}>
                  <td>
                    <Link href={`/admin/projects/${project.id}`}>{project.title}</Link>
                    <div className="small muted">/work/{project.slug}</div>
                  </td>
                  <td>{projectTypeLabel(project.projectType)}</td>
                  <td>{project.categoryName ?? "—"}</td>
                  <td>
                    <StatusBadge status={project.status} />
                    {project.publishedAt ? (
                      <div className="small muted" style={{ marginTop: "0.25rem" }}>
                        {formatDate(project.publishedAt)}
                      </div>
                    ) : null}
                  </td>
                  <td>{project.featured ? "Yes" : "No"}</td>
                  <td>{project.sortOrder}</td>
                  <td className="cell-actions">
                    <Link
                      href={`/admin/projects/${project.id}`}
                      className="btn btn-secondary btn-sm"
                    >
                      Edit
                    </Link>
                    {project.status === "published" ? (
                      <Link
                        href={`/work/${project.slug}`}
                        className="btn btn-ghost btn-sm"
                        target="_blank"
                      >
                        View
                      </Link>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {meta ? <Pagination meta={meta} onOffset={setOffset} /> : null}
    </>
  );
}
