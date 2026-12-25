"use client";

import { useEffect, useRef, useState } from "react";
import type { MediaAsset } from "@company/shared";
import { PUBLIC_API_URL } from "@/lib/config";
import { formatBytes, resolveMediaUrl } from "@/lib/format";
import { LoadingState, ErrorNotice, useAdminQuery } from "./ui";
import { useDialogFocus } from "./useDialogFocus";

export interface PickedMedia {
  id: string;
  url: string;
  title: string;
  altText: string;
}

export function mediaPreviewUrl(id: string): string {
  return `${PUBLIC_API_URL}/api/v1/media/${encodeURIComponent(id)}/file`;
}

/** Preview source for a media asset returned by the API (relative or absolute). */
export function mediaSource(asset: Pick<MediaAsset, "id" | "url">): string {
  return resolveMediaUrl(asset.url) ?? mediaPreviewUrl(asset.id);
}

export function MediaPickerDialog({
  open,
  title = "Choose media",
  onClose,
  onSelect,
}: {
  open: boolean;
  title?: string;
  onClose: () => void;
  onSelect: (media: PickedMedia) => void;
}) {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const path = open
    ? `/admin/media?limit=100${query ? `&q=${encodeURIComponent(query)}` : ""}`
    : null;
  const { data, loading, error, reload } = useAdminQuery<MediaAsset[]>(path);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocus(dialogRef, open);

  useEffect(() => {
    if (!open) {
      setSearch("");
      setQuery("");
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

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
        aria-labelledby="media-picker-title"
      >
        <div className="dialog-head">
          <h2 id="media-picker-title">{title}</h2>
          <button type="button" className="icon-btn" aria-label="Close media picker" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="dialog-body">
          <form
            className="filter-bar"
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              setQuery(search.trim());
            }}
          >
            <div className="form-field form-field-grow">
              <label htmlFor="media-picker-search">Search media</label>
              <input
                id="media-picker-search"
                type="search"
                className="input"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Title, filename or tag"
              />
            </div>
            <button type="submit" className="btn btn-secondary">
              Search
            </button>
            {query ? (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setSearch("");
                  setQuery("");
                }}
              >
                Clear
              </button>
            ) : null}
          </form>
          {loading ? <LoadingState label="Loading media…" /> : null}
          {error ? <ErrorNotice message={error} onRetry={reload} /> : null}
          {!loading && !error && data && data.length === 0 ? (
            <p className="muted">No media matches this view. Upload files from the Media page.</p>
          ) : null}
          {data && data.length > 0 ? (
            <div className="media-grid">
              {data.map((asset) => (
                <button
                  type="button"
                  key={asset.id}
                  className="media-card"
                  onClick={() => {
                    onSelect({ id: asset.id, url: asset.url, title: asset.title || asset.filename, altText: asset.altText });
                    onClose();
                  }}
                >
                  <span className="media-card-preview">
                    {asset.contentType.startsWith("image/") ? (
                      <img src={mediaSource(asset)} alt={asset.altText || asset.title || asset.filename} loading="lazy" />
                    ) : (
                      <span>PDF</span>
                    )}
                  </span>
                  <span className="media-card-body">
                    <strong>{asset.title || asset.filename}</strong>
                    <span>
                      {asset.category} · {formatBytes(asset.sizeBytes)}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <div className="dialog-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function MediaField({
  idPrefix,
  label,
  mediaId,
  previewUrl,
  onChange,
  helpText,
}: {
  idPrefix: string;
  label: string;
  mediaId: string;
  previewUrl?: string | null;
  onChange: (id: string, previewUrl: string | null) => void;
  helpText?: string;
}) {
  const [open, setOpen] = useState(false);
  const src = resolveMediaUrl(mediaId ? previewUrl || mediaPreviewUrl(mediaId) : null);
  return (
    <div className="form-field">
      <span className="form-label" id={`${idPrefix}-label`}>
        {label}
      </span>
      <div className="media-picker-field">
        <div className="media-thumb">
          {src ? (
            <img
              src={src}
              alt=""
              onError={(event) => {
                (event.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
          ) : (
            <span>None</span>
          )}
        </div>
        <div className="admin-inline-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setOpen(true)}
            aria-describedby={`${idPrefix}-help`}
          >
            {mediaId ? "Replace media" : "Choose media"}
          </button>
          {mediaId ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onChange("", null)}
            >
              Remove
            </button>
          ) : null}
        </div>
      </div>
      {mediaId ? <p className="field-hint" style={{ overflowWrap: "anywhere" }}>Media ID: {mediaId}</p> : null}
      <p className="field-hint" id={`${idPrefix}-help`}>
        {helpText ?? "Pick a file uploaded on the Media page."}
      </p>
      <MediaPickerDialog
        open={open}
        onClose={() => setOpen(false)}
        onSelect={(media) => onChange(media.id, media.url)}
      />
    </div>
  );
}
