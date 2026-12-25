"use client";

import { useMemo, useState } from "react";
import type { AuditEntry } from "@company/shared";
import {
  EmptyState,
  ErrorNotice,
  LoadingState,
  PageHead,
  Pagination,
  useAdminQuery,
} from "@/components/admin/ui";
import { formatDateTime } from "@/lib/format";

const ENTITY_TYPES = [
  { value: "", label: "All entities" },
  { value: "project", label: "Project" },
  { value: "project_category", label: "Project category" },
  { value: "service", label: "Service" },
  { value: "article", label: "Article" },
  { value: "article_category", label: "Article category" },
  { value: "media", label: "Media" },
  { value: "team", label: "Team member" },
  { value: "testimonial", label: "Testimonial" },
  { value: "enquiry", label: "Enquiry" },
  { value: "settings", label: "Settings" },
];

export default function AdminAuditPage() {
  const [entityType, setEntityType] = useState("");
  const [offset, setOffset] = useState(0);

  const path = useMemo(() => {
    const params = new URLSearchParams();
    params.set("limit", "25");
    params.set("offset", String(offset));
    if (entityType) params.set("entityType", entityType);
    return `/admin/audit?${params.toString()}`;
  }, [entityType, offset]);

  const { data, meta, loading, error, reload } = useAdminQuery<AuditEntry[]>(path);

  return (
    <>
      <PageHead
        title="Audit log"
        description="Owner actions recorded by the Worker: content changes, settings updates, media uploads and enquiry activity."
      />

      <form className="filter-bar" role="search" aria-label="Filter audit log">
        <div className="form-field">
          <label htmlFor="audit-entity">Entity type</label>
          <select
            id="audit-entity"
            className="select"
            value={entityType}
            onChange={(event) => {
              setEntityType(event.target.value);
              setOffset(0);
            }}
          >
            {ENTITY_TYPES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <button type="button" className="btn btn-secondary" onClick={reload}>
          Refresh
        </button>
      </form>

      {error ? <ErrorNotice message={error} onRetry={reload} /> : null}
      {loading && !data ? <LoadingState label="Loading audit log…" /> : null}
      {data && data.length === 0 && !loading ? (
        <EmptyState title="No audit entries">
          Owner actions will appear here once content, settings or enquiries are changed.
        </EmptyState>
      ) : null}
      {data && data.length > 0 ? (
        <ul className="activity-list">
          {data.map((entry) => {
            const metadataKeys = Object.keys(entry.metadata ?? {});
            return (
              <li className="activity-item" key={entry.id}>
                <div className="cluster-between">
                  <p>{entry.summary}</p>
                  <time dateTime={entry.createdAt}>{formatDateTime(entry.createdAt)}</time>
                </div>
                <span className="small muted">
                  {entry.actorEmail || "system"} · {entry.action} · {entry.entityType}
                  {entry.entityId ? ` · ${entry.entityId}` : ""}
                </span>
                {metadataKeys.length > 0 ? (
                  <details>
                    <summary className="small">Metadata</summary>
                    <pre className="audit-meta">{JSON.stringify(entry.metadata, null, 2)}</pre>
                  </details>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
      {meta ? <Pagination meta={meta} onOffset={setOffset} /> : null}
    </>
  );
}
