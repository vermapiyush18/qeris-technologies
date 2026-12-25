"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  ENQUIRY_STATUSES,
  type EnquiryDetail,
  type EnquiryNote,
} from "@company/shared";
import {
  ConfirmDialog,
  ErrorNotice,
  LoadingState,
  PageHead,
  StatusBadge,
  useAdminApi,
  useAdminQuery,
  useMutation,
} from "@/components/admin/ui";
import { formatDateTime, statusLabel } from "@/lib/format";

interface RetryResult {
  recipient: "admin" | "client";
  status: "sent" | "failed" | "not_configured";
}

export default function AdminEnquiryDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const api = useAdminApi();
  const { data, loading, error, reload } = useAdminQuery<EnquiryDetail>(
    id ? `/admin/enquiries/${encodeURIComponent(id)}` : null,
  );
  const mutation = useMutation();
  const [notice, setNotice] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [noteToDelete, setNoteToDelete] = useState<EnquiryNote | null>(null);
  const [retrying, setRetrying] = useState<"admin" | "client" | null>(null);
  const [retryResult, setRetryResult] = useState<RetryResult | null>(null);

  if (loading && !data) return <LoadingState label="Loading enquiry…" />;
  if (error && !data) {
    return (
      <>
        <PageHead title="Enquiry" />
        <ErrorNotice message={error} onRetry={reload} />
        <Link href="/admin/enquiries" className="text-link">
          Back to enquiries
        </Link>
      </>
    );
  }
  if (!data) return null;

  const updateEnquiry = async (patch: { status?: string; archived?: boolean }) => {
    setNotice(null);
    await mutation.run(async (adminApi) => {
      await adminApi.request(`/admin/enquiries/${encodeURIComponent(data.id)}`, {
        method: "PATCH",
        body: patch,
      });
      reload();
      setNotice("Enquiry updated.");
    });
  };

  const addNote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = noteDraft.trim();
    if (!body) return;
    setNotice(null);
    const result = await mutation.run((adminApi) =>
      adminApi.request<EnquiryNote>(`/admin/enquiries/${encodeURIComponent(data.id)}/notes`, {
        method: "POST",
        body: { body },
      }),
    );
    if (result) {
      setNoteDraft("");
      setNotice("Private note added.");
      reload();
    }
  };

  const saveNote = async (noteId: string) => {
    const body = editDraft.trim();
    if (!body) return;
    setNotice(null);
    const result = await mutation.run((adminApi) =>
      adminApi.request(`/admin/enquiries/${encodeURIComponent(data.id)}/notes/${encodeURIComponent(noteId)}`, {
        method: "PATCH",
        body: { body },
      }),
    );
    if (result !== null) {
      setEditingNoteId(null);
      setEditDraft("");
      setNotice("Note updated.");
      reload();
    }
  };

  const retryNotification = async (recipient: "admin" | "client") => {
    setRetrying(recipient);
    setRetryResult(null);
    setNotice(null);
    try {
      const result = await api.request<RetryResult>(
        `/admin/enquiries/${encodeURIComponent(data.id)}/notifications`,
        { method: "POST", body: { recipient } },
      );
      setRetryResult(result);
      reload();
    } catch (err) {
      mutation.setError(err instanceof Error ? err.message : "The notification retry failed.");
    } finally {
      setRetrying(null);
    }
  };

  return (
    <>
      <PageHead
        title={`Enquiry ${data.referenceCode}`}
        description={`Received ${formatDateTime(data.createdAt)} from ${data.fullName}.`}
        actions={
          <Link href="/admin/enquiries" className="btn btn-secondary btn-sm">
            Back to enquiries
          </Link>
        }
      />
      {mutation.error ? <ErrorNotice message={mutation.error} /> : null}
      {notice ? (
        <div className="notice notice-success" role="status">
          {notice}
        </div>
      ) : null}
      {data.archivedAt ? (
        <div className="notice notice-warn" role="note">
          This enquiry is archived ({formatDateTime(data.archivedAt)}). It remains visible here and is
          hidden from the default active list.
        </div>
      ) : null}

      <div className="admin-grid">
        <section className="admin-panel" aria-labelledby="enquiry-details-title">
          <div className="admin-panel-head">
            <h2 id="enquiry-details-title">Enquiry details</h2>
            <StatusBadge status={data.status} />
          </div>
          <div className="admin-panel-body">
            <dl className="kv-list">
              <div>
                <dt>Reference</dt>
                <dd>{data.referenceCode}</dd>
              </div>
              <div>
                <dt>Name</dt>
                <dd>{data.fullName}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>
                  <a href={`mailto:${data.email}`} className="text-link">
                    {data.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt>Country</dt>
                <dd>{data.country}</dd>
              </div>
              <div>
                <dt>Required service</dt>
                <dd>{data.serviceName}</dd>
              </div>
              <div>
                <dt>Estimated budget</dt>
                <dd>{data.budgetRange}</dd>
              </div>
              <div>
                <dt>Privacy consent recorded</dt>
                <dd>{formatDateTime(data.privacyConsentAt)}</dd>
              </div>
            </dl>
            <div>
              <h3 className="form-label" style={{ marginBottom: "0.4rem" }}>
                Project description
              </h3>
              <p className="admin-prose">{data.projectDescription}</p>
            </div>
            <div>
              <h3 className="form-label" style={{ marginBottom: "0.4rem" }}>
                Reference links
              </h3>
              {data.referenceLinks.length === 0 ? (
                <p className="small muted">None provided.</p>
              ) : (
                <ul className="stack-sm" style={{ margin: 0, paddingLeft: "1.1rem" }}>
                  {data.referenceLinks.map((link) => (
                    <li key={link} style={{ overflowWrap: "anywhere" }}>
                      <a href={link} target="_blank" rel="noopener noreferrer" className="text-link">
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        <div className="stack">
          <section className="admin-panel" aria-labelledby="enquiry-actions-title">
            <div className="admin-panel-head">
              <h2 id="enquiry-actions-title">Status &amp; archive</h2>
            </div>
            <div className="admin-panel-body">
              <div className="form-field">
                <label htmlFor="enquiry-detail-status">Status</label>
                <select
                  id="enquiry-detail-status"
                  className="select"
                  value={data.status}
                  disabled={mutation.busy}
                  onChange={(event) => void updateEnquiry({ status: event.target.value })}
                >
                  {ENQUIRY_STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {statusLabel(value)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="admin-inline-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={mutation.busy}
                  onClick={() => void updateEnquiry({ archived: !data.archivedAt })}
                >
                  {data.archivedAt ? "Unarchive enquiry" : "Archive enquiry"}
                </button>
              </div>
              <p className="field-hint">
                Archiving keeps the record and its activity; it only hides the enquiry
                from the default active list. Use the status field to track progress.
              </p>
            </div>
          </section>

          <section className="admin-panel" aria-labelledby="enquiry-notifications-title">
            <div className="admin-panel-head">
              <h2 id="enquiry-notifications-title">Notifications</h2>
            </div>
            <div className="admin-panel-body">
              <p className="small muted">
                Retries send a fresh email through the configured provider. If Resend is
                not configured, the activity log records “not configured” — nothing is
                sent.
              </p>
              <div className="admin-inline-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={retrying !== null}
                  onClick={() => void retryNotification("admin")}
                >
                  {retrying === "admin" ? "Retrying…" : "Retry admin notification"}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={retrying !== null}
                  onClick={() => void retryNotification("client")}
                >
                  {retrying === "client" ? "Retrying…" : "Retry client confirmation"}
                </button>
              </div>
              {retryResult ? (
                <div
                  className={`notice ${
                    retryResult.status === "sent"
                      ? "notice-success"
                      : retryResult.status === "failed"
                        ? "notice-error"
                        : "notice-info"
                  }`}
                  role="status"
                >
                  {retryResult.recipient === "admin" ? "Admin notification" : "Client confirmation"}:{" "}
                  {retryResult.status === "sent"
                    ? "sent."
                    : retryResult.status === "failed"
                      ? "failed. Check Resend configuration and logs."
                      : "not sent because email delivery is not configured."}
                </div>
              ) : null}
            </div>
          </section>
        </div>
      </div>

      <div className="admin-grid">
        <section className="admin-panel" aria-labelledby="enquiry-notes-title">
          <div className="admin-panel-head">
            <h2 id="enquiry-notes-title">Private notes</h2>
          </div>
          <div className="admin-panel-body">
            <form className="form-field" onSubmit={addNote}>
              <label htmlFor="enquiry-note-new">Add a private note</label>
              <textarea
                id="enquiry-note-new"
                className="textarea textarea-sm"
                value={noteDraft}
                onChange={(event) => setNoteDraft(event.target.value)}
                maxLength={4000}
                placeholder="Only the owner can see notes."
              />
              <div className="admin-inline-actions">
                <button type="submit" className="btn btn-primary btn-sm" disabled={mutation.busy || !noteDraft.trim()}>
                  Add note
                </button>
              </div>
            </form>
            {data.notes.length === 0 ? (
              <p className="muted small">No notes yet.</p>
            ) : (
              <div className="stack">
                {data.notes.map((note) => (
                  <div className="note-item" key={note.id}>
                    {editingNoteId === note.id ? (
                      <>
                        <label className="form-label" htmlFor={`edit-note-${note.id}`}>
                          Edit note
                        </label>
                        <textarea
                          id={`edit-note-${note.id}`}
                          className="textarea textarea-sm"
                          value={editDraft}
                          onChange={(event) => setEditDraft(event.target.value)}
                          maxLength={4000}
                        />
                        <div className="admin-inline-actions">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={mutation.busy || !editDraft.trim()}
                            onClick={() => void saveNote(note.id)}
                          >
                            Save note
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => {
                              setEditingNoteId(null);
                              setEditDraft("");
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p>{note.body}</p>
                        <div className="note-meta">
                          <span>Updated {formatDateTime(note.updatedAt)}</span>
                          <span className="admin-inline-actions">
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => {
                                setEditingNoteId(note.id);
                                setEditDraft(note.body);
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setNoteToDelete(note)}
                            >
                              Delete
                            </button>
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="admin-panel" aria-labelledby="enquiry-activity-title">
          <div className="admin-panel-head">
            <h2 id="enquiry-activity-title">Activity</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={reload}>
              Refresh
            </button>
          </div>
          <div className="admin-panel-body">
            {data.activity.length === 0 ? (
              <p className="muted small">No activity recorded for this enquiry yet.</p>
            ) : (
              <ul className="activity-list">
                {data.activity.map((entry) => (
                  <li className="activity-item" key={entry.id}>
                    <p>{entry.summary}</p>
                    <span className="small muted">{entry.type}</span>
                    <time dateTime={entry.createdAt}>{formatDateTime(entry.createdAt)}</time>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={noteToDelete !== null}
        title="Delete this note?"
        confirmLabel="Delete note"
        danger
        onClose={() => setNoteToDelete(null)}
        onConfirm={async () => {
          if (!noteToDelete) return;
          await api.request(
            `/admin/enquiries/${encodeURIComponent(data.id)}/notes/${encodeURIComponent(noteToDelete.id)}`,
            { method: "DELETE" },
          );
          setNotice("Note deleted.");
          reload();
        }}
      >
        The note text is removed permanently. The enquiry and its activity history stay
        intact.
      </ConfirmDialog>
    </>
  );
}
