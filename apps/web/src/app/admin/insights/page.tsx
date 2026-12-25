"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CONTENT_STATUSES, type ArticleSummary } from "@company/shared";
import { CategoryManager } from "@/components/admin/CategoryManager";
import {
  EmptyState,
  ErrorNotice,
  LoadingState,
  PageHead,
  Pagination,
  StatusBadge,
  useAdminQuery,
} from "@/components/admin/ui";
import { formatDate, statusLabel } from "@/lib/format";

export default function AdminInsightsPage() {
  const [status, setStatus] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [showCategories, setShowCategories] = useState(false);

  const path = useMemo(() => {
    const params = new URLSearchParams();
    params.set("limit", "20");
    params.set("offset", String(offset));
    if (status) params.set("status", status);
    if (search) params.set("q", search);
    return `/admin/articles?${params.toString()}`;
  }, [status, search, offset]);

  const { data, meta, loading, error, reload } = useAdminQuery<ArticleSummary[]>(path);
  const filtered = status !== "" || search !== "";

  return (
    <>
      <PageHead
        title="Insights"
        description="Articles and notes published on the insights page. Drafts stay private until published."
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-expanded={showCategories}
              onClick={() => setShowCategories((value) => !value)}
            >
              {showCategories ? "Hide categories" : "Manage categories"}
            </button>
            <Link href="/admin/insights/new" className="btn btn-primary btn-sm">
              New article
            </Link>
          </>
        }
      />

      <form
        className="filter-bar"
        role="search"
        aria-label="Filter articles"
        onSubmit={(event) => {
          event.preventDefault();
          setOffset(0);
          setSearch(searchInput.trim());
        }}
      >
        <div className="form-field form-field-grow">
          <label htmlFor="insights-search">Search</label>
          <input
            id="insights-search"
            type="search"
            className="input"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Title, summary, author or slug"
          />
        </div>
        <div className="form-field">
          <label htmlFor="insights-status">Status</label>
          <select
            id="insights-status"
            className="select"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setOffset(0);
            }}
          >
            <option value="">All statuses</option>
            {CONTENT_STATUSES.map((value) => (
              <option key={value} value={value}>
                {statusLabel(value)}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-secondary">
          Apply
        </button>
        {filtered ? (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setStatus("");
              setSearchInput("");
              setSearch("");
              setOffset(0);
            }}
          >
            Clear
          </button>
        ) : null}
      </form>

      {showCategories ? (
        <CategoryManager
          endpoint="/admin/article-categories"
          singularLabel="Article"
          usageNoun="articles"
          onChanged={reload}
        />
      ) : null}

      {error ? <ErrorNotice message={error} onRetry={reload} /> : null}
      {loading && !data ? <LoadingState label="Loading articles…" /> : null}
      {data && data.length === 0 && !loading ? (
        <EmptyState title={filtered ? "No articles match this view" : "No articles yet"}>
          {filtered
            ? "Try a different search term or status filter."
            : "Write the first insight article. Only publish material the company can stand behind."}
        </EmptyState>
      ) : null}
      {data && data.length > 0 ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Article</th>
                <th scope="col">Author</th>
                <th scope="col">Category</th>
                <th scope="col">Status</th>
                <th scope="col">Updated</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((article) => (
                <tr key={article.id}>
                  <td>
                    <Link href={`/admin/insights/${article.id}`}>{article.title}</Link>
                    <div className="small muted">/insights/{article.slug}</div>
                  </td>
                  <td>{article.authorName}</td>
                  <td>{article.categoryName ?? "—"}</td>
                  <td>
                    <StatusBadge status={article.status} />
                    {article.publishedAt ? (
                      <div className="small muted" style={{ marginTop: "0.25rem" }}>
                        {formatDate(article.publishedAt)}
                      </div>
                    ) : null}
                  </td>
                  <td className="small">{formatDate(article.updatedAt)}</td>
                  <td className="cell-actions">
                    <Link
                      href={`/admin/insights/${article.id}`}
                      className="btn btn-secondary btn-sm"
                    >
                      Edit
                    </Link>
                    {article.status === "published" ? (
                      <Link
                        href={`/insights/${article.slug}`}
                        className="btn btn-ghost btn-sm"
                        target="_blank"
                      >
                        View
                      </Link>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {meta ? <Pagination meta={meta} onOffset={setOffset} /> : null}
    </>
  );
}
