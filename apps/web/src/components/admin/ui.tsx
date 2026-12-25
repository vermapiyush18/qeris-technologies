"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useDialogFocus } from "./useDialogFocus";
import type { PaginationMeta } from "@/lib/api";
import { getErrorMessage } from "@/lib/api";
import { statusLabel } from "@/lib/format";
import {
  useAdminApi,
  type AdminApiContextValue,
  type AdminRequestOptions,
} from "./AdminContext";

export { useAdminApi };

export interface QueryState<T> {
  data: T | null;
  meta: PaginationMeta | undefined;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

/** Fetch an admin API path with loading, error and reload semantics. */
export function useAdminQuery<T>(path: string | null): QueryState<T> {
  const api = useAdminApi();
  const [tick, setTick] = useState(0);
  const [state, setState] = useState<{
    data: T | null;
    meta: PaginationMeta | undefined;
    loading: boolean;
    error: string | null;
  }>({ data: null, meta: undefined, loading: Boolean(path), error: null });

  useEffect(() => {
    if (!path) {
      setState({ data: null, meta: undefined, loading: false, error: null });
      return;
    }
    let cancelled = false;
    setState((current) => ({ ...current, loading: true, error: null }));
    api
      .requestEnvelope<T>(path)
      .then((envelope) => {
        if (cancelled) return;
        setState({ data: envelope.data, meta: envelope.meta, loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setState({
          data: null,
          meta: undefined,
          loading: false,
          error: getErrorMessage(error, "The data could not be loaded."),
        });
      });
    return () => {
      cancelled = true;
    };
  }, [api, path, tick]);

  const reload = useCallback(() => setTick((value) => value + 1), []);
  return { ...state, reload };
}

export function PageHead({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="admin-page-head">
      <div>
        <h1>{title}</h1>
        {description ? <p>{description}</p> : null}
      </div>
      {actions ? <div className="admin-inline-actions">{actions}</div> : null}
    </div>
  );
}

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <p className="loading-state" role="status" aria-live="polite">
      {label}
    </p>
  );
}

export function ErrorNotice({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="notice notice-error" role="alert">
      <p>{message}</p>
      {onRetry ? (
        <div className="admin-inline-actions" style={{ marginTop: "0.6rem" }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
            Try again
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`status-badge status-${status}`}>{statusLabel(status)}</span>;
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <h2 className="section-title-sm">{title}</h2>
      {children ? <p className="muted">{children}</p> : null}
      {action}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocus(dialogRef, open);

  useEffect(() => {
    if (!open) {
      setBusy(false);
      setError(null);
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, busy, onClose]);

  if (!open) return null;

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      setBusy(false);
      onClose();
    } catch (err) {
      setBusy(false);
      setError(getErrorMessage(err, "The action could not be completed."));
    }
  };

  return (
    <div
      className="dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div
        className="dialog"
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        style={{ width: "min(30rem, 100%)" }}
      >
        <div className="dialog-head">
          <h2 id="confirm-dialog-title">{title}</h2>
          <button type="button" className="icon-btn" aria-label="Close dialog" onClick={onClose} disabled={busy}>
            ×
          </button>
        </div>
        <div className="dialog-body">
          {children ? <div className="body-copy small">{children}</div> : null}
          {error ? (
            <div className="notice notice-error" role="alert">
              {error}
            </div>
          ) : null}
        </div>
        <div className="dialog-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={danger ? "btn btn-danger" : "btn btn-primary"}
            onClick={() => void confirm()}
            disabled={busy}
          >
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Pagination({
  meta,
  onOffset,
}: {
  meta: { total: number; limit: number; offset: number };
  onOffset: (offset: number) => void;
}) {
  if (meta.total <= meta.limit) return null;
  const start = meta.total === 0 ? 0 : meta.offset + 1;
  const end = Math.min(meta.offset + meta.limit, meta.total);
  return (
    <nav className="pagination" aria-label="Pagination">
      <span>
        Showing {start}–{end} of {meta.total}
      </span>
      <div className="pagination-actions">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={meta.offset <= 0}
          onClick={() => onOffset(Math.max(0, meta.offset - meta.limit))}
        >
          Previous
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={meta.offset + meta.limit >= meta.total}
          onClick={() => onOffset(meta.offset + meta.limit)}
        >
          Next
        </button>
      </div>
    </nav>
  );
}

/** Show a helper for handling mutations with local loading/error/notice state. */
export function useMutation() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const api = useAdminApi();

  const run = useCallback(
    async <T,>(fn: (api: AdminApiContextValue) => Promise<T>): Promise<T | null> => {
      setBusy(true);
      setError(null);
      try {
        return await fn(api);
      } catch (err) {
        setError(getErrorMessage(err, "The action could not be completed."));
        return null;
      } finally {
        setBusy(false);
      }
    },
    [api],
  );

  return { busy, error, setError, run };
}

export function formatFlatDate(value: unknown): string {
  return value ? String(value) : "";
}

export function toDateTimeLocal(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

export function fromDateTimeLocal(value: string): string | null {
  if (!value.trim()) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().replace(/\.\d{3}Z$/, "Z");
}

export function describeRequestError(error: unknown, fallback: string): string {
  return getErrorMessage(error, fallback);
}

export type { AdminRequestOptions };
