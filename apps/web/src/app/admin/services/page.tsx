"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ANIMATION_SPECS,
  CONTENT_STATUSES,
  type Service,
} from "@company/shared";
import {
  ConfirmDialog,
  ErrorNotice,
  LoadingState,
  PageHead,
  StatusBadge,
  useAdminApi,
  useAdminQuery,
} from "@/components/admin/ui";
import { formatDateTime, statusLabel } from "@/lib/format";

export default function AdminServicesPage() {
  const api = useAdminApi();
  const { data, meta, loading, error, reload } = useAdminQuery<Service[]>(
    "/admin/services?limit=100",
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Service | null>(null);

  const canReorder = Boolean(data && data.length > 0 && (meta?.total ?? data.length) <= data.length);

  const changeStatus = async (service: Service, status: string) => {
    if (!data) return;
    setBusyId(service.id);
    setActionError(null);
    setNotice(null);
    try {
      await api.request(`/admin/services/${encodeURIComponent(service.id)}/status`, {
        method: "PATCH",
        body: { status },
      });
      setNotice(`“${service.name}” set to ${statusLabel(status).toLowerCase()}.`);
      reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "The status could not be changed.");
    } finally {
      setBusyId(null);
    }
  };

  const move = async (index: number, direction: -1 | 1) => {
    if (!data) return;
    const target = index + direction;
    if (target < 0 || target >= data.length) return;
    const ids = data.map((item) => item.id);
    const [moved] = ids.splice(index, 1);
    if (!moved) return;
    ids.splice(target, 0, moved);
    setReordering(true);
    setActionError(null);
    setNotice(null);
    try {
      await api.request("/admin/services/reorder", { method: "PATCH", body: { ids } });
      setNotice("Service order updated.");
      reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "The order could not be saved.");
    } finally {
      setReordering(false);
    }
  };

  return (
    <>
      <PageHead
        title="Services"
        description="The ten service pages, their public order and status. Reordering updates the order on the home page and services index."
        actions={
          <Link href="/admin/services/new" className="btn btn-primary btn-sm">
            New service
          </Link>
        }
      />

      {actionError ? <ErrorNotice message={actionError} /> : null}
      {notice ? (
        <div className="notice notice-success" role="status">
          {notice}
        </div>
      ) : null}
      {loading && !data ? <LoadingState label="Loading services…" /> : null}
      {error ? <ErrorNotice message={error} onRetry={reload} /> : null}
      {data && data.length === 0 ? (
        <div className="empty-state">
          <h2 className="section-title-sm">No services yet</h2>
          <p className="muted">
            Services are seeded by migration 0002. You can also create one manually.
          </p>
          <Link href="/admin/services/new" className="btn btn-primary btn-sm">
            New service
          </Link>
        </div>
      ) : null}
      {data && data.length > 0 ? (
        <>
          {!canReorder ? (
            <div className="notice notice-warn">
              Reordering requires the full service list. Reload to fetch all records before moving
              items.
            </div>
          ) : null}
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Service</th>
                  <th scope="col">Animation</th>
                  <th scope="col">Status</th>
                  <th scope="col">Updated</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.map((service, index) => (
                  <tr key={service.id}>
                    <td>
                      <div className="admin-inline-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          aria-label={`Move ${service.name} up`}
                          disabled={reordering || !canReorder || index === 0}
                          onClick={() => void move(index, -1)}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          aria-label={`Move ${service.name} down`}
                          disabled={reordering || !canReorder || index === data.length - 1}
                          onClick={() => void move(index, 1)}
                        >
                          ↓
                        </button>
                        <span className="small muted">{service.sortOrder}</span>
                      </div>
                    </td>
                    <td>
                      <Link href={`/admin/services/${service.id}`}>{service.name}</Link>
                      <div className="small muted">/services/{service.slug}</div>
                    </td>
                    <td className="cell-wrap small">
                      {ANIMATION_SPECS[service.animationKey]?.title ?? service.animationKey}
                      <div className="muted">{service.animationKey}</div>
                    </td>
                    <td>
                      <StatusBadge status={service.status} />
                      <div style={{ marginTop: "0.4rem", maxWidth: "11rem" }}>
                        <select
                          className="select admin-select-inline"
                          aria-label={`Status for ${service.name}`}
                          value={service.status}
                          disabled={busyId === service.id}
                          onChange={(event) => void changeStatus(service, event.target.value)}
                        >
                          {CONTENT_STATUSES.map((value) => (
                            <option key={value} value={value}>
                              {statusLabel(value)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="small">{formatDateTime(service.updatedAt)}</td>
                    <td className="cell-actions">
                      <Link
                        href={`/admin/services/${service.id}`}
                        className="btn btn-secondary btn-sm"
                      >
                        Edit
                      </Link>
                      {service.status === "published" ? (
                        <Link
                          href={`/services/${service.slug}`}
                          className="btn btn-ghost btn-sm"
                          target="_blank"
                        >
                          View
                        </Link>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setPendingDelete(service)}
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      <ConfirmDialog
        open={pendingDelete !== null}
        title={`Delete “${pendingDelete?.name ?? ""}”?`}
        confirmLabel="Delete service"
        danger
        onClose={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (!pendingDelete) return;
          await api.request(`/admin/services/${encodeURIComponent(pendingDelete.id)}`, {
            method: "DELETE",
          });
          setNotice(`Deleted service “${pendingDelete.name}”.`);
          reload();
        }}
      >
        This permanently removes the service page. Projects linked to it lose the link. Published
        services must be unpublished or archived first.
      </ConfirmDialog>
    </>
  );
}
