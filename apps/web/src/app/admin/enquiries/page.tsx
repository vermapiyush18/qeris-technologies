"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ENQUIRY_STATUSES,
  type EnquirySummary,
} from "@company/shared";
import {
  EmptyState,
  ErrorNotice,
  LoadingState,
  PageHead,
  Pagination,
  StatusBadge,
  useAdminQuery,
} from "@/components/admin/ui";
import { formatDateTime, statusLabel } from "@/lib/format";

export default function AdminEnquiriesPage() {
  const [status, setStatus] = useState("");
  const [archived, setArchived] = useState("0");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);

  const path = useMemo(() => {
    const searchParams = new URLSearchParams();
    searchParams.set("limit", "20");
    searchParams.set("offset", String(offset));
    searchParams.set("archived", archived);
    if (status) searchParams.set("status", status);
    if (search) searchParams.set("q", search);
    return `/admin/enquiries?${searchParams.toString()}`;
  }, [status, archived, search, offset]);

  const { data, meta, loading, error, reload } = useAdminQuery<EnquirySummary[]>(path);

  return (
    <>
      <PageHead
        title="Enquiries"
        description="Private enquiry submissions. Search, review, update status, add notes and retry notifications. Only the owner can view these records."
      />
      <form
        className="filter-bar"
        role="search"
        aria-label="Filter enquiries"
        onSubmit={(event) => {
          event.preventDefault();
          setOffset(0);
          setSearch(searchInput.trim());
        }}
      >
        <div className="form-field form-field-grow">
          <label htmlFor="enquiry-search">Search</label>
          <input
            id="enquiry-search"
            type="search"
            className="input"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Name, email, reference, service or description"
          />
        </div>
        <div className="form-field">
          <label htmlFor="enquiry-status">Status</label>
          <select
            id="enquiry-status"
            className="select"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setOffset(0);
            }}
          >
            <option value="">All statuses</option>
            {ENQUIRY_STATUSES.map((value) => (
              <option key={value} value={value}>
                {statusLabel(value)}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="enquiry-archived">Archive view</label>
          <select
            id="enquiry-archived"
            className="select"
            value={archived}
            onChange={(event) => {
              setArchived(event.target.value);
              setOffset(0);
            }}
          >
            <option value="0">Active</option>
            <option value="1">Archived</option>
            <option value="all">All</option>
          </select>
        </div>
        <button type="submit" className="btn btn-secondary">
          Apply
        </button>
        {status || search || archived !== "0" ? (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setStatus("");
              setArchived("0");
              setSearchInput("");
              setSearch("");
              setOffset(0);
            }}
          >
            Clear
          </button>
        ) : null}
      </form>

      {error ? <ErrorNotice message={error} onRetry={reload} /> : null}
      {loading && !data ? <LoadingState label="Loading enquiries…" /> : null}
      {data && data.length === 0 && !loading ? (
        <EmptyState title="No enquiries match this view">
          Try a different status, archive view or search term.
        </EmptyState>
      ) : null}
      {data && data.length > 0 ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Reference</th>
                <th scope="col">From</th>
                <th scope="col">Service</th>
                <th scope="col">Budget</th>
                <th scope="col">Status</th>
                <th scope="col">Received</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((enquiry) => (
                <tr key={enquiry.id}>
                  <td>
                    <Link href={`/admin/enquiries/${enquiry.id}`}>{enquiry.referenceCode}</Link>
                  </td>
                  <td>
                    <strong>{enquiry.fullName}</strong>
                    <div className="small muted">
                      {enquiry.email} · {enquiry.country}
                    </div>
                  </td>
                  <td>{enquiry.serviceName}</td>
                  <td className="cell-wrap small">{enquiry.budgetRange}</td>
                  <td>
                    <StatusBadge status={enquiry.status} />
                    {enquiry.archivedAt ? (
                      <div className="small muted" style={{ marginTop: "0.25rem" }}>
                        Archived
                      </div>
                    ) : null}
                  </td>
                  <td className="small">{formatDateTime(enquiry.createdAt)}</td>
                  <td className="cell-actions">
                    <Link
                      href={`/admin/enquiries/${enquiry.id}`}
                      className="btn btn-secondary btn-sm"
                    >
                      Open
                    </Link>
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
