"use client";

import Link from "next/link";
import type { OverviewResponse } from "@company/shared";
import { ErrorNotice, LoadingState, PageHead, StatusBadge, useAdminQuery } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/format";

export default function AdminOverviewPage() {
  const { data, loading, error, reload } = useAdminQuery<OverviewResponse>("/admin/overview");

  return (
    <>
      <PageHead
        title="Overview"
        description="Live counts from the database: enquiries, content, services and recent owner activity."
        actions={
          <>
            <Link href="/admin/enquiries" className="btn btn-secondary btn-sm">
              Review enquiries
            </Link>
            <Link href="/admin/projects/new" className="btn btn-primary btn-sm">
              New project
            </Link>
          </>
        }
      />
      {loading && !data ? <LoadingState label="Loading dashboard…" /> : null}
      {error ? <ErrorNotice message={error} onRetry={reload} /> : null}
      {data ? (
        <>
          <section aria-labelledby="overview-stats-title">
            <h2 id="overview-stats-title" className="sr-only">
              Summary counts
            </h2>
            <div className="stat-grid">
              <div className="stat">
                <span className="stat-label">Enquiries</span>
                <span className="stat-value">{data.enquiries.total}</span>
                <span className="stat-detail">
                  {data.enquiries.new} new · {data.enquiries.pending} active ·{" "}
                  {data.enquiries.archived} archived
                </span>
              </div>
              <div className="stat">
                <span className="stat-label">Projects</span>
                <span className="stat-value">{data.projects.total}</span>
                <span className="stat-detail">
                  {data.projects.published} published · {data.projects.draft} draft ·{" "}
                  {data.projects.archived} archived
                </span>
              </div>
              <div className="stat">
                <span className="stat-label">Insights</span>
                <span className="stat-value">{data.articles.published}</span>
                <span className="stat-detail">
                  {data.articles.published} published · {data.articles.draft} draft
                </span>
              </div>
              <div className="stat">
                <span className="stat-label">Services &amp; media</span>
                <span className="stat-value">
                  {data.services.published}/{data.services.total}
                </span>
                <span className="stat-detail">
                  services published · {data.media.total} media assets stored
                </span>
              </div>
            </div>
          </section>

          <div className="admin-grid">
            <section className="admin-panel" aria-labelledby="overview-enquiries-title">
              <div className="admin-panel-head">
                <h2 id="overview-enquiries-title">Recent enquiries</h2>
                <Link href="/admin/enquiries" className="text-link small">
                  View all
                </Link>
              </div>
              <div className="admin-panel-body">
                {data.recentEnquiries.length === 0 ? (
                  <p className="muted">
                    No enquiries yet. Enquiries submitted from the public contact form
                    appear here.
                  </p>
                ) : (
                  <ul className="activity-list">
                    {data.recentEnquiries.map((enquiry) => (
                      <li className="activity-item" key={enquiry.id}>
                        <div className="cluster-between">
                          <Link href={`/admin/enquiries/${enquiry.id}`} className="text-link">
                            {enquiry.fullName} · {enquiry.referenceCode}
                          </Link>
                          <StatusBadge status={enquiry.status} />
                        </div>
                        <p>
                          {enquiry.serviceName} · {enquiry.budgetRange}
                        </p>
                        <time dateTime={enquiry.createdAt}>{formatDateTime(enquiry.createdAt)}</time>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            <section className="admin-panel" aria-labelledby="overview-activity-title">
              <div className="admin-panel-head">
                <h2 id="overview-activity-title">Recent activity</h2>
                <Link href="/admin/audit" className="text-link small">
                  Audit log
                </Link>
              </div>
              <div className="admin-panel-body">
                {data.recentActivity.length === 0 ? (
                  <p className="muted">No owner actions have been recorded yet.</p>
                ) : (
                  <ul className="activity-list">
                    {data.recentActivity.map((entry) => (
                      <li className="activity-item" key={entry.id}>
                        <p>{entry.summary}</p>
                        <span className="small muted">
                          {entry.actorEmail || "system"} · {entry.action}
                        </span>
                        <time dateTime={entry.createdAt}>{formatDateTime(entry.createdAt)}</time>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
        </>
      ) : null}
    </>
  );
}
