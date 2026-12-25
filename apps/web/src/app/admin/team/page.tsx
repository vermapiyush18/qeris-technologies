"use client";

import Link from "next/link";
import { useState } from "react";
import type { TeamMember } from "@company/shared";
import {
  ConfirmDialog,
  ErrorNotice,
  LoadingState,
  PageHead,
  StatusBadge,
  useAdminApi,
  useAdminQuery,
} from "@/components/admin/ui";

export default function AdminTeamPage() {
  const api = useAdminApi();
  const { data, loading, error, reload } = useAdminQuery<TeamMember[]>("/admin/team?limit=100");
  const [pendingDelete, setPendingDelete] = useState<TeamMember | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <>
      <PageHead
        title="Team"
        description="Team profiles shown on the public team page. Leave the list empty rather than inventing people."
        actions={
          <Link href="/admin/team/new" className="btn btn-primary btn-sm">
            New team member
          </Link>
        }
      />

      {notice ? (
        <div className="notice notice-success" role="status">
          {notice}
        </div>
      ) : null}
      {error ? <ErrorNotice message={error} onRetry={reload} /> : null}
      {loading && !data ? <LoadingState label="Loading team…" /> : null}
      {data && data.length === 0 && !loading ? (
        <div className="empty-state">
          <h2 className="section-title-sm">No team members yet</h2>
          <p className="muted">
            The public team page currently shows an honest empty state. Add real profiles when they
            are ready to be shown.
          </p>
          <Link href="/admin/team/new" className="btn btn-primary btn-sm">
            New team member
          </Link>
        </div>
      ) : null}
      {data && data.length > 0 ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Role</th>
                <th scope="col">Status</th>
                <th scope="col">Sort</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((member) => (
                <tr key={member.id}>
                  <td>
                    <Link href={`/admin/team/${member.id}`}>{member.name}</Link>
                    {member.skills.length > 0 ? (
                      <div className="small muted">{member.skills.join(" · ")}</div>
                    ) : null}
                  </td>
                  <td>{member.role}</td>
                  <td>
                    <StatusBadge status={member.status} />
                  </td>
                  <td>{member.sortOrder}</td>
                  <td className="cell-actions">
                    <Link href={`/admin/team/${member.id}`} className="btn btn-secondary btn-sm">
                      Edit
                    </Link>
                    {member.status !== "published" ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setPendingDelete(member)}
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
        title={`Delete “${pendingDelete?.name ?? ""}”?`}
        confirmLabel="Delete member"
        danger
        onClose={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (!pendingDelete) return;
          await api.request(`/admin/team/${encodeURIComponent(pendingDelete.id)}`, {
            method: "DELETE",
          });
          setNotice(`Deleted team member “${pendingDelete.name}”.`);
          reload();
        }}
      >
        This permanently deletes the profile. Published profiles must be unpublished or archived
        first.
      </ConfirmDialog>
    </>
  );
}
