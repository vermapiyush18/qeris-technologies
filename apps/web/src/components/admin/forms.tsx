"use client";

import { useCallback, useState } from "react";
import { ApiError, getErrorMessage, getFieldErrors } from "@/lib/api";
import { useAdminApi } from "./AdminContext";

export function FieldError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p className="field-error" role="alert">
      {message}
    </p>
  );
}

export function slugifyInput(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 80);
}

/** Local blank string helper for optional fields. */
export function blankToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

/** Manage saving, top-level error text and server field errors for an editor form. */
export function useAdminSave() {
  const api = useAdminApi();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clear = useCallback(() => {
    setError(null);
    setFieldErrors({});
  }, []);

  const save = useCallback(
    async <T,>(
      path: string,
      method: "POST" | "PATCH" | "DELETE",
      body?: unknown,
      rethrow = false,
    ): Promise<T | null> => {
      setSaving(true);
      setError(null);
      setFieldErrors({});
      try {
        return await api.request<T>(path, { method, body });
      } catch (err) {
        setFieldErrors(getFieldErrors(err));
        if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
          setError(
            Object.keys(getFieldErrors(err)).length > 0
              ? "Some fields need attention. Check the messages below and try again."
              : err.message,
          );
        } else {
          setError(getErrorMessage(err, "The changes could not be saved."));
        }
        if (rethrow) throw err;
        return null;
      } finally {
        setSaving(false);
      }
    },
    [api],
  );

  return { saving, error, fieldErrors, setError, setFieldErrors, clear, save };
}
