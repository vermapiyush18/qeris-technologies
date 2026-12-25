"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type {
  MediaAsset,
  MediaUsageReference,
} from "@company/shared";
import {
  ALLOWED_MEDIA_TYPES,
  MAX_UPLOAD_BYTES,
} from "@company/shared";
import { ApiError, getFieldErrors } from "@/lib/api";
import { formatBytes, formatDateTime, resolveMediaUrl, statusLabel } from "@/lib/format";
import {
  ConfirmDialog,
  ErrorNotice,
  LoadingState,
  PageHead,
  Pagination,
  StatusBadge,
  useAdminApi,
  useAdminQuery,
} from "./ui";
import { FieldError, useAdminSave } from "./forms";
import { mediaPreviewUrl, mediaSource } from "./MediaPicker";
import { useDialogFocus } from "./useDialogFocus";

interface MediaListItem extends MediaAsset {
  usage: { published: number; drafts: number };
}

interface MediaDetail extends MediaAsset {
  usage: { published: number; drafts: number };
  references: MediaUsageReference[];
}

const ACCEPT = ALLOWED_MEDIA_TYPES.join(",");

function formatTags(tags: string[]): string {
  return tags.join(", ");
}

function parseTagInput(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function UploadPanel({ onUploaded }: { onUploaded: () => void }) {
  const api = useAdminApi();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [altText, setAltText] = useState("");
  const [category, setCategory] = useState("general");
  const [tags, setTags] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const fileInputId = "media-upload-file";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    setNotice(null);
    if (!file) {
      setFieldErrors({ file: "Choose a file to upload." });
      return;
    }
    if (file.size <= 0) {
      setFieldErrors({ file: "The file is empty." });
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setFieldErrors({ file: "Uploads are limited to 5 MiB." });
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      if (title.trim()) form.append("title", title.trim());
      if (altText.trim()) form.append("altText", altText.trim());
      form.append("category", category.trim() || "general");
      if (tags.trim()) form.append("tags", tags.trim());
      const asset = await api.request<MediaListItem>("/admin/media", {
        method: "POST",
        body: form,
      });
      setNotice(`Uploaded “${asset.filename}”.`);
      setFile(null);
      setTitle("");
      setAltText("");
      setCategory("general");
      setTags("");
      const input = document.getElementById(fileInputId) as HTMLInputElement | null;
      if (input) input.value = "";
      onUploaded();
    } catch (err) {
      const errors = getFieldErrors(err);
      setFieldErrors(errors);
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        setError(
          Object.keys(errors).length > 0
            ? "Some upload fields need attention."
            : err.message,
        );
      } else {
        setError(err instanceof Error ? err.message : "The upload failed.");
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="admin-panel" aria-labelledby="media-upload-title">
      <div className="admin-panel-head">
        <h2 id="media-upload-title">Upload media</h2>
      </div>
      <div className="admin-panel-body">
        <p className="small muted">
          JPEG, PNG, WebP, GIF or PDF, up to 5 MiB. File type is detected from the file contents,
          not the extension.
        </p>
        <form className="stack" onSubmit={submit} noValidate>
          <div className="upload-drop">
            <label htmlFor={fileInputId}>
              File <span className="required-mark">*</span>
            </label>
            <input
              id={fileInputId}
              type="file"
              className="input"
              accept={ACCEPT}
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
            <p className="field-hint">
              {file ? `${file.name} · ${formatBytes(file.size)}` : "No file selected yet."}
            </p>
            <FieldError message={fieldErrors.file} />
          </div>
          {error ? <ErrorNotice message={error} /> : null}
          {notice ? (
            <div className="notice notice-success" role="status">
              {notice}
            </div>
          ) : null}
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="media-upload-title">
                Title <span className="optional-mark">optional</span>
              </label>
              <input
                id="media-upload-title"
                className="input"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={160}
              />
              <FieldError message={fieldErrors.title} />
            </div>
            <div className="form-field">
              <label htmlFor="media-upload-alt">
                Alt text <span className="optional-mark">optional</span>
              </label>
              <input
                id="media-upload-alt"
                className="input"
                value={altText}
                onChange={(event) => setAltText(event.target.value)}
                maxLength={320}
              />
              <FieldError message={fieldErrors.altText} />
            </div>
            <div className="form-field">
              <label htmlFor="media-upload-category">Category</label>
              <input
                id="media-upload-category"
                className="input"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                maxLength={60}
              />
              <FieldError message={fieldErrors.category} />
            </div>
            <div className="form-field">
              <label htmlFor="media-upload-tags">Tags (comma-separated)</label>
              <input
                id="media-upload-tags"
                className="input"
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                placeholder="project, hero, team"
              />
              <FieldError message={fieldErrors.tags} />
            </div>
          </div>
          <div className="admin-inline-actions">
            <button type="submit" className="btn btn-primary btn-sm" disabled={uploading}>
              {uploading ? "Uploading…" : "Upload file"}
            </button>
            {file ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setFile(null);
                  const input = document.getElementById(fileInputId) as HTMLInputElement | null;
                  if (input) input.value = "";
                }}
              >
                Clear file
              </button>
            ) : null}
          </div>
        </form>
      </div>
    </section>
  );
}

function MediaDetailBody({
  detail,
  onClose,
  onChanged,
}: {
  detail: MediaDetail;
  onClose: () => void;
  onChanged: () => void;
}) {
  const api = useAdminApi();
  const { saving, error, fieldErrors, clear, save } = useAdminSave();
  const [title, setTitle] = useState(detail.title);
  const [altText, setAltText] = useState(detail.altText);
  const [category, setCategory] = useState(detail.category);
  const [tags, setTags] = useState(formatTags(detail.tags));
  const [notice, setNotice] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [blockedReferences, setBlockedReferences] = useState<MediaUsageReference[]>([]);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const src = resolveMediaUrl(detail.url) ?? mediaPreviewUrl(detail.id);

  const saveMetadata = async () => {
    setNotice(null);
    clear();
    const updated = await save<MediaDetail>(
      `/admin/media/${encodeURIComponent(detail.id)}`,
      "PATCH",
      {
        title: title.trim(),
        altText: altText.trim(),
        category: category.trim() || "general",
        tags: parseTagInput(tags),
      },
    );
    if (updated) {
      setNotice("Metadata saved.");
      onChanged();
    }
  };

  return (
    <div className="dialog-body">
      <div className="admin-media-detail">
        <div className="stack-sm">
          <div className="admin-preview-image" style={{ display: "grid", placeItems: "center" }}>
            {detail.contentType.startsWith("image/") ? (
              <img
                src={src}
                alt={detail.altText || detail.title || detail.filename}
                style={{ maxWidth: "100%", maxHeight: "22rem" }}
              />
            ) : (
              <span style={{ padding: "2rem" }}>PDF document</span>
            )}
          </div>
          <dl className="kv-list">
            <div>
              <dt>Filename</dt>
              <dd>{detail.filename}</dd>
            </div>
            <div>
              <dt>Type</dt>
              <dd>{detail.contentType}</dd>
            </div>
            <div>
              <dt>Size</dt>
              <dd>{formatBytes(detail.sizeBytes)}</dd>
            </div>
            <div>
              <dt>Dimensions</dt>
              <dd>
                {detail.width && detail.height ? `${detail.width} × ${detail.height}` : "—"}
              </dd>
            </div>
            <div>
              <dt>Uploaded</dt>
              <dd>{formatDateTime(detail.createdAt)}</dd>
            </div>
            <div>
              <dt>Usage</dt>
              <dd>
                {detail.usage.published} published · {detail.usage.drafts} draft/unpublished
              </dd>
            </div>
          </dl>
          <a href={src} target="_blank" rel="noopener noreferrer" className="text-link small">
            Open original file
          </a>
        </div>

        <div className="stack">
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              void saveMetadata();
            }}
            noValidate
          >
            <div className="form-field">
              <label htmlFor="media-detail-title">Title</label>
              <input
                id="media-detail-title"
                className="input"
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  clear();
                }}
                maxLength={160}
              />
              <FieldError message={fieldErrors.title} />
            </div>
            <div className="form-field">
              <label htmlFor="media-detail-alt">Alt text</label>
              <textarea
                id="media-detail-alt"
                className="textarea textarea-sm"
                value={altText}
                onChange={(event) => {
                  setAltText(event.target.value);
                  clear();
                }}
                maxLength={320}
              />
              <p className="field-hint">Describe the image content for screen readers.</p>
              <FieldError message={fieldErrors.altText} />
            </div>
            <div className="form-field">
              <label htmlFor="media-detail-category">Category</label>
              <input
                id="media-detail-category"
                className="input"
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  clear();
                }}
                maxLength={60}
              />
              <FieldError message={fieldErrors.category} />
            </div>
            <div className="form-field">
              <label htmlFor="media-detail-tags">Tags (comma-separated)</label>
              <input
                id="media-detail-tags"
                className="input"
                value={tags}
                onChange={(event) => {
                  setTags(event.target.value);
                  clear();
                }}
              />
              <FieldError message={fieldErrors.tags} />
            </div>
            {error ? <ErrorNotice message={error} /> : null}
            {notice ? (
              <div className="notice notice-success" role="status">
                {notice}
              </div>
            ) : null}
            <div className="admin-inline-actions">
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                {saving ? "Saving…" : "Save metadata"}
              </button>
            </div>
          </form>

          <div className="stack-sm">
            <h3 className="form-label">References</h3>
            {detail.references.length === 0 ? (
              <p className="small muted">This file is not referenced by any content yet.</p>
            ) : (
              <ul className="activity-list">
                {detail.references.map((ref) => (
                  <li className="activity-item" key={`${ref.type}-${ref.id}`}>
                    <div className="cluster-between">
                      <span>{ref.title}</span>
                      <StatusBadge status={ref.status} />
                    </div>
                    <span className="small muted">{ref.type}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="admin-inline-actions">
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                setDeleteError(null);
                setBlockedReferences([]);
                setDeleteOpen(true);
              }}
            >
              Delete media
            </button>
          </div>
          {deleteError ? <ErrorNotice message={deleteError} /> : null}
          {blockedReferences.length > 0 ? (
            <div className="notice notice-warn">
              <strong>This file is in use by live content:</strong>
              <ul>
                {blockedReferences.map((ref) => (
                  <li key={`${ref.type}-${ref.id}`}>
                    {ref.title} ({ref.type}, {statusLabel(ref.status)})
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this media file?"
        confirmLabel="Delete permanently"
        danger
        onClose={() => setDeleteOpen(false)}
        onConfirm={async () => {
          setDeleteError(null);
          setBlockedReferences([]);
          try {
            await api.request(`/admin/media/${encodeURIComponent(detail.id)}`, {
              method: "DELETE",
            });
            onChanged();
            onClose();
          } catch (err) {
            if (err instanceof ApiError && err.code === "MEDIA_IN_USE") {
              const refs = Array.isArray(err.details?.references)
                ? (err.details?.references as MediaUsageReference[])
                : [];
              setBlockedReferences(refs);
              setDeleteError(null);
              return;
            }
            setDeleteError(err instanceof Error ? err.message : "The file could not be deleted.");
            throw err;
          }
        }}
      >
        Deleting removes the stored file and its metadata. Files still used by published content or
        live settings cannot be deleted.
      </ConfirmDialog>
    </div>
  );
}

function MediaDetailDialog({
  mediaId,
  onClose,
  onChanged,
}: {
  mediaId: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { data, loading, error, reload } = useAdminQuery<MediaDetail>(
    `/admin/media/${encodeURIComponent(mediaId)}`,
  );
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocus(dialogRef, true);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="dialog"
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="media-detail-dialog-title"
        style={{ width: "min(58rem, 100%)" }}
      >
        <div className="dialog-head">
          <h2 id="media-detail-dialog-title">Media details</h2>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close media details"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        {loading && !data ? (
          <div className="dialog-body">
            <LoadingState label="Loading media…" />
          </div>
        ) : null}
        {error && !data ? (
          <div className="dialog-body">
            <ErrorNotice message={error} onRetry={reload} />
          </div>
        ) : null}
        {data ? (
          <MediaDetailBody
            key={`${data.id}-${data.updatedAt}`}
            detail={data}
            onClose={onClose}
            onChanged={onChanged}
          />
        ) : null}
        <div className="dialog-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function MediaLibrary() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [categoryInput, setCategoryInput] = useState("");
  const [category, setCategory] = useState("");
  const [offset, setOffset] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const path = useMemo(() => {
    const params = new URLSearchParams();
    params.set("limit", "24");
    params.set("offset", String(offset));
    if (search) params.set("q", search);
    if (category) params.set("category", category);
    return `/admin/media?${params.toString()}`;
  }, [search, category, offset]);

  const { data, meta, loading, error, reload } = useAdminQuery<MediaListItem[]>(path);
  const filtered = search !== "" || category !== "";

  return (
    <>
      <PageHead
        title="Media"
        description="Files used by projects, services, insights, team profiles and settings. Upload once, then pick from the library in editors."
      />

      <UploadPanel onUploaded={reload} />

      <form
        className="filter-bar"
        role="search"
        aria-label="Filter media"
        onSubmit={(event) => {
          event.preventDefault();
          setOffset(0);
          setSearch(searchInput.trim());
          setCategory(categoryInput.trim());
        }}
      >
        <div className="form-field form-field-grow">
          <label htmlFor="media-search">Search</label>
          <input
            id="media-search"
            type="search"
            className="input"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Title, filename, alt text or tag"
          />
        </div>
        <div className="form-field">
          <label htmlFor="media-category-filter">Category</label>
          <input
            id="media-category-filter"
            className="input"
            value={categoryInput}
            onChange={(event) => setCategoryInput(event.target.value)}
            placeholder="Exact category name"
          />
        </div>
        <button type="submit" className="btn btn-secondary">
          Apply
        </button>
        {filtered ? (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setSearchInput("");
              setCategoryInput("");
              setSearch("");
              setCategory("");
              setOffset(0);
            }}
          >
            Clear
          </button>
        ) : null}
      </form>

      {error ? <ErrorNotice message={error} onRetry={reload} /> : null}
      {loading && !data ? <LoadingState label="Loading media…" /> : null}
      {data && data.length === 0 && !loading ? (
        <div className="empty-state">
          <h2 className="section-title-sm">
            {filtered ? "No media matches this view" : "No media uploaded yet"}
          </h2>
          <p className="muted">
            {filtered
              ? "Try a different search term or category."
              : "Upload images or PDFs above to use them across the site."}
          </p>
        </div>
      ) : null}
      {data && data.length > 0 ? (
        <>
          <div className="media-grid">
            {data.map((asset) => (
              <div
                key={asset.id}
                style={{ display: "grid", gap: "0.4rem" }}
              >
                <button
                  type="button"
                  className="media-card"
                  style={{ width: "100%", cursor: "pointer" }}
                  aria-label={`Open details for ${asset.title || asset.filename}`}
                  onClick={() => setSelectedId(asset.id)}
                >
                  <span className="media-card-preview">
                    {asset.contentType.startsWith("image/") ? (
                      <img
                        src={mediaSource(asset)}
                        alt={asset.altText || asset.title || asset.filename}
                        loading="lazy"
                      />
                    ) : (
                      <span>PDF</span>
                    )}
                  </span>
                  <span className="media-card-body">
                    <strong>{asset.title || asset.filename}</strong>
                    <span>
                      {asset.category} · {formatBytes(asset.sizeBytes)}
                    </span>
                    <span>
                      {asset.usage.published} published · {asset.usage.drafts} draft
                    </span>
                  </span>
                </button>
              </div>
            ))}
          </div>
          <Pagination meta={meta ?? { total: data.length, limit: 24, offset }} onOffset={setOffset} />
        </>
      ) : null}
      {meta && data && data.length === 0 ? (
        <Pagination meta={meta} onOffset={setOffset} />
      ) : null}

      {selectedId ? (
        <MediaDetailDialog
          mediaId={selectedId}
          onClose={() => setSelectedId(null)}
          onChanged={reload}
        />
      ) : null}
    </>
  );
}
