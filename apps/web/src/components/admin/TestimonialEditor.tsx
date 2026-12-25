"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { ProjectSummary, Testimonial } from "@company/shared";
import { MediaField } from "./MediaPicker";
import {
  ConfirmDialog,
  ErrorNotice,
  LoadingState,
  PageHead,
  StatusBadge,
  useAdminQuery,
} from "./ui";
import { FieldError, blankToNull, useAdminSave } from "./forms";
import { formatDateTime } from "@/lib/format";

interface TestimonialForm {
  quote: string;
  authorName: string;
  authorRole: string;
  company: string;
  avatarMediaId: string;
  avatarPreviewUrl: string;
  projectId: string;
  sourceUrl: string;
  consentConfirmed: boolean;
  status: string;
  sortOrder: string;
}

function initialForm(testimonial: Testimonial | null): TestimonialForm {
  if (!testimonial) {
    return {
      quote: "",
      authorName: "",
      authorRole: "",
      company: "",
      avatarMediaId: "",
      avatarPreviewUrl: "",
      projectId: "",
      sourceUrl: "",
      consentConfirmed: false,
      status: "draft",
      sortOrder: "0",
    };
  }
  return {
    quote: testimonial.quote,
    authorName: testimonial.authorName,
    authorRole: testimonial.authorRole,
    company: testimonial.company,
    avatarMediaId: testimonial.avatarMediaId ?? "",
    avatarPreviewUrl: testimonial.avatarUrl ?? "",
    projectId: testimonial.projectId ?? "",
    sourceUrl: testimonial.sourceUrl ?? "",
    consentConfirmed: testimonial.consentConfirmed,
    status: testimonial.status,
    sortOrder: String(testimonial.sortOrder),
  };
}

function TestimonialFormFields({
  testimonialId,
  initial,
  projects,
}: {
  testimonialId: string | null;
  initial: Testimonial | null;
  projects: ProjectSummary[];
}) {
  const router = useRouter();
  const { saving, error, fieldErrors, setError, setFieldErrors, clear, save } = useAdminSave();
  const [form, setForm] = useState<TestimonialForm>(() => initialForm(initial));
  const [notice, setNotice] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const set = <K extends keyof TestimonialForm>(key: K, value: TestimonialForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    clear();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);
    clear();
    if (form.status === "published" && !form.consentConfirmed) {
      setError("Record consent before publishing a testimonial.");
      setFieldErrors({ consentConfirmed: "Record consent before publishing a testimonial." });
      return;
    }
    const payload = {
      quote: form.quote.trim(),
      authorName: form.authorName.trim(),
      authorRole: form.authorRole.trim(),
      company: form.company.trim(),
      avatarMediaId: blankToNull(form.avatarMediaId),
      projectId: blankToNull(form.projectId),
      sourceUrl: blankToNull(form.sourceUrl),
      consentConfirmed: form.consentConfirmed,
      status: form.status,
      sortOrder: Number.isFinite(Number(form.sortOrder)) ? Number(form.sortOrder) : 0,
    };
    const saved = testimonialId
      ? await save<Testimonial>(
          `/admin/testimonials/${encodeURIComponent(testimonialId)}`,
          "PATCH",
          payload,
        )
      : await save<Testimonial>("/admin/testimonials", "POST", payload);
    if (!saved) return;
    if (!testimonialId) {
      router.replace(`/admin/testimonials/${saved.id}`);
      return;
    }
    setForm(initialForm(saved));
    setNotice("Testimonial saved.");
  };

  return (
    <form className="admin-form" onSubmit={submit} noValidate>
      {error ? <ErrorNotice message={error} /> : null}
      {notice ? (
        <div className="notice notice-success" role="status">
          {notice}
        </div>
      ) : null}

      <section className="form-section" aria-labelledby="testimonial-content-title">
        <div className="form-section-head">
          <h2 id="testimonial-content-title">Testimonial</h2>
          <p>Only publish real quotes with recorded permission.</p>
        </div>
        <div className="form-grid">
          <div className="form-field form-field-full">
            <label htmlFor="testimonial-quote">
              Quote <span className="required-mark">*</span>
            </label>
            <textarea
              id="testimonial-quote"
              className="textarea"
              value={form.quote}
              onChange={(event) => set("quote", event.target.value)}
              maxLength={2000}
              required
            />
            <FieldError message={fieldErrors.quote} />
          </div>
          <div className="form-field">
            <label htmlFor="testimonial-author">
              Author name <span className="required-mark">*</span>
            </label>
            <input
              id="testimonial-author"
              className="input"
              value={form.authorName}
              onChange={(event) => set("authorName", event.target.value)}
              maxLength={120}
              required
            />
            <FieldError message={fieldErrors.authorName} />
          </div>
          <div className="form-field">
            <label htmlFor="testimonial-role">
              Author role <span className="optional-mark">optional</span>
            </label>
            <input
              id="testimonial-role"
              className="input"
              value={form.authorRole}
              onChange={(event) => set("authorRole", event.target.value)}
              maxLength={120}
            />
            <FieldError message={fieldErrors.authorRole} />
          </div>
          <div className="form-field">
            <label htmlFor="testimonial-company">
              Company <span className="optional-mark">optional</span>
            </label>
            <input
              id="testimonial-company"
              className="input"
              value={form.company}
              onChange={(event) => set("company", event.target.value)}
              maxLength={120}
            />
            <FieldError message={fieldErrors.company} />
          </div>
          <div className="form-field">
            <label htmlFor="testimonial-source">
              Source URL <span className="optional-mark">optional</span>
            </label>
            <input
              id="testimonial-source"
              className="input"
              type="url"
              value={form.sourceUrl}
              onChange={(event) => set("sourceUrl", event.target.value)}
              placeholder="https://… (e.g. public review or original message)"
            />
            <FieldError message={fieldErrors.sourceUrl} />
          </div>
          <div className="form-field">
            <MediaField
              idPrefix="testimonial-avatar"
              label="Avatar (optional)"
              mediaId={form.avatarMediaId}
              previewUrl={form.avatarPreviewUrl || null}
              onChange={(id, url) => {
                setForm((current) => ({
                  ...current,
                  avatarMediaId: id,
                  avatarPreviewUrl: url ?? "",
                }));
                clear();
              }}
            />
            <FieldError message={fieldErrors.avatarMediaId} />
          </div>
          <div className="form-field">
            <label htmlFor="testimonial-project">
              Linked project <span className="optional-mark">optional</span>
            </label>
            <select
              id="testimonial-project"
              className="select"
              value={form.projectId}
              onChange={(event) => set("projectId", event.target.value)}
            >
              <option value="">No linked project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title}
                  {project.status !== "published" ? ` (${project.status})` : ""}
                </option>
              ))}
            </select>
            <FieldError message={fieldErrors.projectId} />
          </div>
          <div className="form-field">
            <label htmlFor="testimonial-status">Status</label>
            <select
              id="testimonial-status"
              className="select"
              value={form.status}
              onChange={(event) => set("status", event.target.value)}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
            <FieldError message={fieldErrors.status} />
          </div>
          <div className="form-field">
            <label htmlFor="testimonial-sort-order">Sort order</label>
            <input
              id="testimonial-sort-order"
              className="input"
              type="number"
              min={0}
              max={100000}
              value={form.sortOrder}
              onChange={(event) => set("sortOrder", event.target.value)}
            />
            <FieldError message={fieldErrors.sortOrder} />
          </div>
          <div className="form-field form-field-full">
            <div className="checkbox-field">
              <input
                id="testimonial-consent"
                type="checkbox"
                checked={form.consentConfirmed}
                onChange={(event) => set("consentConfirmed", event.target.checked)}
              />
              <label htmlFor="testimonial-consent">
                Consent confirmed: the author has agreed to this quote, name, role/company and avatar
                being published on this site. Consent is required before publishing.
              </label>
            </div>
            <FieldError message={fieldErrors.consentConfirmed} />
          </div>
        </div>
      </section>

      <div className="editor-actions">
        <div className="admin-inline-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving…" : testimonialId ? "Save changes" : "Create testimonial"}
          </button>
          <Link href="/admin/testimonials" className="btn btn-secondary">
            Cancel
          </Link>
          {testimonialId && initial && initial.status !== "published" ? (
            <button type="button" className="btn btn-danger" onClick={() => setDeleteOpen(true)}>
              Delete testimonial
            </button>
          ) : null}
        </div>
        <span className="small muted">
          {initial ? (
            <>
              <StatusBadge status={initial.status} /> Updated {formatDateTime(initial.updatedAt)}
            </>
          ) : (
            "New testimonial · saved as draft unless you choose otherwise"
          )}
        </span>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this testimonial?"
        confirmLabel="Delete testimonial"
        danger
        onClose={() => setDeleteOpen(false)}
        onConfirm={async () => {
          if (!testimonialId) return;
          await save<{ deleted: boolean }>(
            `/admin/testimonials/${encodeURIComponent(testimonialId)}`,
            "DELETE",
            undefined,
            true,
          );
          router.push("/admin/testimonials");
        }}
      >
        The testimonial is removed permanently. Published testimonials must be unpublished or
        archived first.
      </ConfirmDialog>
    </form>
  );
}

export function TestimonialEditor({ testimonialId }: { testimonialId?: string }) {
  const testimonialQuery = useAdminQuery<Testimonial>(
    testimonialId ? `/admin/testimonials/${encodeURIComponent(testimonialId)}` : null,
  );
  const projectsQuery = useAdminQuery<ProjectSummary[]>("/admin/projects?limit=100");

  if (testimonialId && testimonialQuery.loading && !testimonialQuery.data) {
    return (
      <>
        <PageHead title="Edit testimonial" />
        <LoadingState label="Loading testimonial…" />
      </>
    );
  }
  if (testimonialId && testimonialQuery.error && !testimonialQuery.data) {
    return (
      <>
        <PageHead title="Edit testimonial" />
        <ErrorNotice message={testimonialQuery.error} onRetry={testimonialQuery.reload} />
        <Link href="/admin/testimonials" className="text-link">
          Back to testimonials
        </Link>
      </>
    );
  }
  if (projectsQuery.error) {
    return (
      <>
        <PageHead title={testimonialId ? "Edit testimonial" : "New testimonial"} />
        <ErrorNotice message={projectsQuery.error} onRetry={projectsQuery.reload} />
        <Link href="/admin/testimonials" className="text-link">
          Back to testimonials
        </Link>
      </>
    );
  }
  const testimonial = testimonialQuery.data ?? null;
  return (
    <>
      <PageHead
        title={testimonial ? `Edit testimonial: ${testimonial.authorName}` : "New testimonial"}
        description={
          testimonial
            ? "Update the quote, attribution, consent record and publication state."
            : "Add a testimonial. Publishing requires recorded consent."
        }
        actions={
          <Link href="/admin/testimonials" className="btn btn-secondary btn-sm">
            Back to testimonials
          </Link>
        }
      />
      <TestimonialFormFields
        key={testimonial?.id ?? "new"}
        testimonialId={testimonialId ?? null}
        initial={testimonial}
        projects={projectsQuery.data ?? []}
      />
    </>
  );
}
