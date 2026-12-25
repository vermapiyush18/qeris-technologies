"use client";

import Link from "next/link";
import { useState } from "react";
import type { Testimonial } from "@company/shared";
import {
  ConfirmDialog,
  ErrorNotice,
  LoadingState,
  PageHead,
  StatusBadge,
  useAdminApi,
  useAdminQuery,
} from "@/components/admin/ui";

export default function AdminTestimonialsPage() {
  const api = useAdminApi();
  const { data, loading, error, reload } = useAdminQuery<Testimonial[]>(
    "/admin/testimonials?limit=100",
  );
  const [pendingDelete, setPendingDelete] = useState<Testimonial | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <>
      <PageHead
        title="Testimonials"
        description="Quotes shown on the home and about pages. A testimonial cannot be published until consent is recorded."
        actions={
          <Link href="/admin/testimonials/new" className="btn btn-primary btn-sm">
            New testimonial
          </Link>
        }
      />

      {notice ? (
        <div className="notice notice-success" role="status">
          {notice}
        </div>
      ) : null}
      {error ? <ErrorNotice message={error} onRetry={reload} /> : null}
      {loading && !data ? <LoadingState label="Loading testimonials…" /> : null}
      {data && data.length === 0 && !loading ? (
        <div className="empty-state">
          <h2 className="section-title-sm">No testimonials yet</h2>
          <p className="muted">
            The public site hides testimonial sections when there are none. Add a real, consented
            quote when available.
          </p>
          <Link href="/admin/testimonials/new" className="btn btn-primary btn-sm">
            New testimonial
          </Link>
        </div>
      ) : null}
      {data && data.length > 0 ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Author</th>
                <th scope="col">Quote</th>
                <th scope="col">Consent</th>
                <th scope="col">Status</th>
                <th scope="col">Sort</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((testimonial) => (
                <tr key={testimonial.id}>
                  <td>
                    <Link href={`/admin/testimonials/${testimonial.id}`}>
                      {testimonial.authorName}
                    </Link>
                    <div className="small muted">
                      {[testimonial.authorRole, testimonial.company].filter(Boolean).join(", ") ||
                        "—"}
                    </div>
                  </td>
                  <td className="cell-wrap">
                    {testimonial.quote.length > 140
                      ? `${testimonial.quote.slice(0, 140)}…`
                      : testimonial.quote}
                  </td>
                  <td>
                    {testimonial.consentConfirmed ? (
                      <span className="status-badge status-published">Recorded</span>
                    ) : (
                      <span className="status-badge status-rejected">Missing</span>
                    )}
                  </td>
                  <td>
                    <StatusBadge status={testimonial.status} />
                  </td>
                  <td>{testimonial.sortOrder}</td>
                  <td className="cell-actions">
                    <Link
                      href={`/admin/testimonials/${testimonial.id}`}
                      className="btn btn-secondary btn-sm"
                    >
                      Edit
                    </Link>
                    {testimonial.status !== "published" ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setPendingDelete(testimonial)}
                      >
                        Delete
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <ConfirmDialog
        open={pendingDelete !== null}
        title={`Delete testimonial from ${pendingDelete?.authorName ?? ""}?`}
        confirmLabel="Delete testimonial"
        danger
        onClose={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (!pendingDelete) return;
          await api.request(`/admin/testimonials/${encodeURIComponent(pendingDelete.id)}`, {
            method: "DELETE",
          });
          setNotice("Testimonial deleted.");
          reload();
        }}
      >
        This permanently deletes the testimonial. Published testimonials must be unpublished or
        archived first.
      </ConfirmDialog>
    </>
  );
}
