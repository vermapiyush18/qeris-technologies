"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import {
  ConfirmDialog,
  ErrorNotice,
  LoadingState,
  useAdminApi,
  useAdminQuery,
} from "./ui";
import { FieldError, useAdminSave } from "./forms";

interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}

function CategoryRow({
  category,
  endpoint,
  onChanged,
  onRequestDelete,
}: {
  category: AdminCategory;
  endpoint: string;
  onChanged: () => void;
  onRequestDelete: (category: AdminCategory) => void;
}) {
  const { saving, error, fieldErrors, clear, save } = useAdminSave();
  const [name, setName] = useState(category.name);
  const [slug, setSlug] = useState(category.slug);
  const [sortOrder, setSortOrder] = useState(String(category.sortOrder));

  useEffect(() => {
    setName(category.name);
    setSlug(category.slug);
    setSortOrder(String(category.sortOrder));
  }, [category.name, category.slug, category.sortOrder]);

  const dirty =
    name !== category.name ||
    slug !== category.slug ||
    sortOrder !== String(category.sortOrder);

  const commit = async () => {
    const result = await save<AdminCategory>(
      `${endpoint}/${encodeURIComponent(category.id)}`,
      "PATCH",
      {
        name: name.trim(),
        slug: slug.trim(),
        sortOrder: Number(sortOrder),
      },
    );
    if (result) {
      clear();
      onChanged();
    }
  };

  return (
    <div className="stack-sm">
      <div className="admin-category-row">
        <input
          className="input"
          aria-label={`Category name for ${category.name}`}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <input
          className="input"
          aria-label={`Category slug for ${category.name}`}
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
        />
        <input
          className="input"
          type="number"
          min={0}
          max={10000}
          aria-label={`Sort order for ${category.name}`}
          value={sortOrder}
          onChange={(event) => setSortOrder(event.target.value)}
        />
        <div className="admin-inline-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={saving || !dirty || !name.trim()}
            onClick={() => void commit()}
          >
            {saving ? "Saving…" : "Save"}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onRequestDelete(category)}
            aria-label={`Delete category ${category.name}`}
          >
            Delete
          </button>
        </div>
      </div>
      <FieldError message={fieldErrors.name} />
      <FieldError message={fieldErrors.slug} />
      <FieldError message={fieldErrors.sortOrder} />
      {error ? <p className="field-error">{error}</p> : null}
    </div>
  );
}

export function CategoryManager({
  endpoint,
  singularLabel,
  usageNoun,
  onChanged,
}: {
  endpoint: string;
  singularLabel: string;
  usageNoun: string;
  onChanged?: () => void;
}) {
  const api = useAdminApi();
  const { data, loading, error, reload } = useAdminQuery<AdminCategory[]>(endpoint);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AdminCategory | null>(null);
  const [forceDelete, setForceDelete] = useState<AdminCategory | null>(null);
  const { saving, error: saveError, fieldErrors, clear, save } = useAdminSave();

  const refreshAll = () => {
    reload();
    onChanged?.();
  };

  const add = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);
    const body: Record<string, unknown> = {
      name: name.trim(),
      sortOrder: Number(sortOrder),
    };
    if (slug.trim()) body.slug = slug.trim();
    const result = await save<AdminCategory>(endpoint, "POST", body);
    if (result) {
      setName("");
      setSlug("");
      setSortOrder("0");
      setNotice(`Created ${singularLabel.toLowerCase()} “${result.name}”.`);
      clear();
      refreshAll();
    }
  };

  return (
    <section className="admin-panel" aria-labelledby="category-manager-title">
      <div className="admin-panel-head">
        <h2 id="category-manager-title">{singularLabel} categories</h2>
        <button type="button" className="btn btn-ghost btn-sm" onClick={reload}>
          Refresh
        </button>
      </div>
      <div className="admin-panel-body">
        <p className="small muted">
          Categories group {usageNoun} on the public site. Changing a slug changes its filter URL;
          existing references keep working via the stored id.
        </p>
        <form className="stack-sm" onSubmit={add}>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="new-category-name">Category name</label>
              <input
                id="new-category-name"
                className="input"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Retail"
                required
              />
              <FieldError message={fieldErrors.name} />
            </div>
            <div className="form-field">
              <label htmlFor="new-category-slug">
                Slug <span className="optional-mark">optional</span>
              </label>
              <input
                id="new-category-slug"
                className="input"
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
                placeholder="Generated from name if blank"
              />
              <FieldError message={fieldErrors.slug} />
            </div>
            <div className="form-field">
              <label htmlFor="new-category-order">Sort order</label>
              <input
                id="new-category-order"
                className="input"
                type="number"
                min={0}
                max={10000}
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
              />
              <FieldError message={fieldErrors.sortOrder} />
            </div>
            <div className="form-field" style={{ alignSelf: "end" }}>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={saving || !name.trim()}
              >
                {saving ? "Adding…" : `Add ${singularLabel.toLowerCase()} category`}
              </button>
            </div>
          </div>
        </form>
        {saveError ? <ErrorNotice message={saveError} /> : null}
        {notice ? (
          <div className="notice notice-success" role="status">
            {notice}
          </div>
        ) : null}
        {loading && !data ? <LoadingState label="Loading categories…" /> : null}
        {error ? <ErrorNotice message={error} onRetry={reload} /> : null}
        {data && data.length === 0 ? (
          <p className="small muted">No categories yet. Add the first one above.</p>
        ) : null}
        {data && data.length > 0 ? (
          <div className="stack">
            {data.map((category) => (
              <CategoryRow
                key={category.id}
                category={category}
                endpoint={endpoint}
                onChanged={() => {
                  setNotice(null);
                  refreshAll();
                }}
                onRequestDelete={(entry) => {
                  setNotice(null);
                  setPendingDelete(entry);
                }}
              />
            ))}
          </div>
        ) : null}
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title={`Delete “${pendingDelete?.name ?? ""}”?`}
        confirmLabel="Delete category"
        danger
        onClose={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (!pendingDelete) return;
          try {
            await api.request(`${endpoint}/${encodeURIComponent(pendingDelete.id)}`, {
              method: "DELETE",
            });
            setNotice(`Deleted category “${pendingDelete.name}”.`);
            refreshAll();
          } catch (err) {
            if (err instanceof ApiError && err.code === "CATEGORY_IN_USE") {
              setForceDelete(pendingDelete);
              return;
            }
            throw err;
          }
        }}
      >
        The category is removed permanently. If any {usageNoun} use it, you will be asked to
        unassign them first.
      </ConfirmDialog>

      <ConfirmDialog
        open={forceDelete !== null}
        title="Category is still in use"
        confirmLabel={`Unassign and delete`}
        danger
        onClose={() => setForceDelete(null)}
        onConfirm={async () => {
          if (!forceDelete) return;
          await api.request(
            `${endpoint}/${encodeURIComponent(forceDelete.id)}?force=1`,
            { method: "DELETE" },
          );
          setNotice(
            `Deleted category “${forceDelete.name}” and removed it from any ${usageNoun} that used it.`,
          );
          refreshAll();
        }}
      >
        One or more {usageNoun} still point at “{forceDelete?.name}”. Continuing removes the
        category from those records and deletes the category itself. The records are not deleted.
      </ConfirmDialog>
    </section>
  );
}
