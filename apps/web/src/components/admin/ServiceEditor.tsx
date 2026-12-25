"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  ANIMATION_KEYS,
  ANIMATION_SPECS,
  type FaqItem,
  type Service,
  type TextBlock,
} from "@company/shared";
import { FaqEditor, TextBlockEditor, ChipEditor } from "./editors";
import { MediaField } from "./MediaPicker";
import {
  ConfirmDialog,
  ErrorNotice,
  LoadingState,
  PageHead,
  StatusBadge,
  fromDateTimeLocal,
  toDateTimeLocal,
  useAdminQuery,
} from "./ui";
import { FieldError, blankToNull, slugifyInput, useAdminSave } from "./forms";
import { formatDateTime } from "@/lib/format";

interface ServiceForm {
  name: string;
  slug: string;
  tagline: string;
  summary: string;
  intro: string;
  problems: TextBlock[];
  solutions: TextBlock[];
  capabilities: TextBlock[];
  technologies: string[];
  approach: TextBlock[];
  faqs: FaqItem[];
  animationKey: string;
  heroImageMediaId: string;
  heroPreviewUrl: string;
  seoTitle: string;
  seoDescription: string;
  status: string;
  sortOrder: string;
  publishedAt: string;
}

function initialForm(service: Service | null): ServiceForm {
  if (!service) {
    return {
      name: "",
      slug: "",
      tagline: "",
      summary: "",
      intro: "",
      problems: [],
      solutions: [],
      capabilities: [],
      technologies: [],
      approach: [],
      faqs: [],
      animationKey: "neural-network",
      heroImageMediaId: "",
      heroPreviewUrl: "",
      seoTitle: "",
      seoDescription: "",
      status: "draft",
      sortOrder: "0",
      publishedAt: "",
    };
  }
  return {
    name: service.name,
    slug: service.slug,
    tagline: service.tagline,
    summary: service.summary,
    intro: service.intro,
    problems: service.problems,
    solutions: service.solutions,
    capabilities: service.capabilities,
    technologies: service.technologies,
    approach: service.approach,
    faqs: service.faqs,
    animationKey: service.animationKey,
    heroImageMediaId: service.heroImageMediaId ?? "",
    heroPreviewUrl: service.heroImageUrl ?? "",
    seoTitle: service.seoTitle,
    seoDescription: service.seoDescription,
    status: service.status,
    sortOrder: String(service.sortOrder),
    publishedAt: toDateTimeLocal(service.publishedAt),
  };
}

function ServiceFormFields({
  serviceId,
  initial,
}: {
  serviceId: string | null;
  initial: Service | null;
}) {
  const router = useRouter();
  const { saving, error, fieldErrors, clear, save } = useAdminSave();
  const [form, setForm] = useState<ServiceForm>(() => initialForm(initial));
  const [notice, setNotice] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const set = <K extends keyof ServiceForm>(key: K, value: ServiceForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    clear();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      tagline: form.tagline.trim(),
      summary: form.summary.trim(),
      intro: form.intro.trim(),
      problems: form.problems,
      solutions: form.solutions,
      capabilities: form.capabilities,
      technologies: form.technologies,
      approach: form.approach,
      faqs: form.faqs,
      animationKey: form.animationKey,
      heroImageMediaId: blankToNull(form.heroImageMediaId),
      seoTitle: form.seoTitle.trim(),
      seoDescription: form.seoDescription.trim(),
      status: form.status,
      sortOrder: Number.isFinite(Number(form.sortOrder)) ? Number(form.sortOrder) : 0,
      publishedAt: fromDateTimeLocal(form.publishedAt),
    };
    const saved = serviceId
      ? await save<Service>(`/admin/services/${encodeURIComponent(serviceId)}`, "PATCH", payload)
      : await save<Service>("/admin/services", "POST", payload);
    if (!saved) return;
    if (!serviceId) {
      router.replace(`/admin/services/${saved.id}`);
      return;
    }
    setForm(initialForm(saved));
    setNotice("Service saved.");
  };

  return (
    <form className="admin-form" onSubmit={submit} noValidate>
      {error ? <ErrorNotice message={error} /> : null}
      {notice ? (
        <div className="notice notice-success" role="status">
          {notice}
        </div>
      ) : null}

      <section className="form-section" aria-labelledby="service-basics-title">
        <div className="form-section-head">
          <h2 id="service-basics-title">Basics</h2>
          <p>The service name, URL and summary appear across the site.</p>
        </div>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="service-name">
              Name <span className="required-mark">*</span>
            </label>
            <input
              id="service-name"
              className="input"
              value={form.name}
              onChange={(event) => set("name", event.target.value)}
              maxLength={120}
              required
            />
            <FieldError message={fieldErrors.name} />
          </div>
          <div className="form-field">
            <label htmlFor="service-slug">
              Slug <span className="required-mark">*</span>
            </label>
            <div className="admin-inline-actions">
              <input
                id="service-slug"
                className="input"
                style={{ flex: "1 1 12rem" }}
                value={form.slug}
                onChange={(event) => set("slug", event.target.value)}
                maxLength={80}
                placeholder="lowercase-with-hyphens"
                required
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={!form.name.trim()}
                onClick={() => set("slug", slugifyInput(form.name))}
              >
                From name
              </button>
            </div>
            <p className="field-hint">Public URL: /services/{form.slug || "…"}</p>
            <FieldError message={fieldErrors.slug} />
          </div>
          <div className="form-field form-field-full">
            <label htmlFor="service-tagline">
              Tagline <span className="optional-mark">optional</span>
            </label>
            <input
              id="service-tagline"
              className="input"
              value={form.tagline}
              onChange={(event) => set("tagline", event.target.value)}
              maxLength={200}
            />
            <FieldError message={fieldErrors.tagline} />
          </div>
          <div className="form-field form-field-full">
            <label htmlFor="service-summary">
              Summary <span className="required-mark">*</span>
            </label>
            <textarea
              id="service-summary"
              className="textarea textarea-sm"
              value={form.summary}
              onChange={(event) => set("summary", event.target.value)}
              maxLength={320}
              required
            />
            <p className="field-hint">10–320 characters, used on service cards and lists.</p>
            <FieldError message={fieldErrors.summary} />
          </div>
          <div className="form-field form-field-full">
            <label htmlFor="service-intro">
              Intro <span className="required-mark">*</span>
            </label>
            <textarea
              id="service-intro"
              className="textarea"
              value={form.intro}
              onChange={(event) => set("intro", event.target.value)}
              maxLength={3000}
              required
            />
            <FieldError message={fieldErrors.intro} />
          </div>
          <div className="form-field">
            <label htmlFor="service-animation">
              Animation scene <span className="required-mark">*</span>
            </label>
            <select
              id="service-animation"
              className="select"
              value={form.animationKey}
              onChange={(event) => set("animationKey", event.target.value)}
            >
              {ANIMATION_KEYS.map((key) => (
                <option key={key} value={key}>
                  {ANIMATION_SPECS[key].title} ({key})
                </option>
              ))}
            </select>
            <p className="field-hint">
              {ANIMATION_SPECS[form.animationKey as keyof typeof ANIMATION_SPECS]?.objective}
            </p>
            <FieldError message={fieldErrors.animationKey} />
          </div>
          <div className="form-field">
            <label htmlFor="service-status">Status</label>
            <select
              id="service-status"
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
            <label htmlFor="service-published-at">
              Publish date <span className="optional-mark">optional</span>
            </label>
            <input
              id="service-published-at"
              className="input"
              type="datetime-local"
              value={form.publishedAt}
              onChange={(event) => set("publishedAt", event.target.value)}
            />
            <FieldError message={fieldErrors.publishedAt} />
          </div>
          <div className="form-field">
            <label htmlFor="service-sort-order">Sort order</label>
            <input
              id="service-sort-order"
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
            <MediaField
              idPrefix="service-hero"
              label="Hero image (optional)"
              mediaId={form.heroImageMediaId}
              previewUrl={form.heroPreviewUrl || null}
              onChange={(id, url) => {
                setForm((current) => ({
                  ...current,
                  heroImageMediaId: id,
                  heroPreviewUrl: url ?? "",
                }));
                clear();
              }}
            />
            <FieldError message={fieldErrors.heroImageMediaId} />
          </div>
        </div>
      </section>

      <section className="form-section" aria-labelledby="service-content-title">
        <div className="form-section-head">
          <h2 id="service-content-title">Service detail</h2>
          <p>Structured blocks used in the service page sections.</p>
        </div>
        <div className="stack">
          <TextBlockEditor
            idPrefix="service-problems"
            label="Problems addressed"
            description="Title and body pairs describing the problems clients bring."
            values={form.problems}
            onChange={(values) => set("problems", values)}
            titlePlaceholder="Problem title"
            bodyPlaceholder="Problem description"
            addLabel="Add problem"
          />
          <FieldError message={fieldErrors.problems} />
          <TextBlockEditor
            idPrefix="service-solutions"
            label="Solutions"
            description="How the service responds to those problems."
            values={form.solutions}
            onChange={(values) => set("solutions", values)}
            titlePlaceholder="Solution title"
            bodyPlaceholder="Solution description"
            addLabel="Add solution"
          />
          <FieldError message={fieldErrors.solutions} />
          <TextBlockEditor
            idPrefix="service-capabilities"
            label="Capabilities"
            description="What is included or offered."
            values={form.capabilities}
            onChange={(values) => set("capabilities", values)}
            titlePlaceholder="Capability title"
            bodyPlaceholder="Capability description"
            addLabel="Add capability"
          />
          <FieldError message={fieldErrors.capabilities} />
          <TextBlockEditor
            idPrefix="service-approach"
            label="Approach"
            description="How the work runs from kickoff to delivery."
            values={form.approach}
            onChange={(values) => set("approach", values)}
            titlePlaceholder="Step title"
            bodyPlaceholder="Step description"
            addLabel="Add step"
          />
          <FieldError message={fieldErrors.approach} />
          <ChipEditor
            idPrefix="service-technologies"
            label="Technologies"
            values={form.technologies}
            onChange={(values) => set("technologies", values)}
          />
          <FieldError message={fieldErrors.technologies} />
          <FaqEditor values={form.faqs} onChange={(values) => set("faqs", values)} />
          <FieldError message={fieldErrors.faqs} />
        </div>
      </section>

      <section className="form-section" aria-labelledby="service-seo-title">
        <div className="form-section-head">
          <h2 id="service-seo-title">SEO overrides</h2>
          <p>Optional. Blank values fall back to the name and summary.</p>
        </div>
        <div className="form-grid">
          <div className="form-field form-field-full">
            <label htmlFor="service-seo-title-field">SEO title</label>
            <input
              id="service-seo-title-field"
              className="input"
              value={form.seoTitle}
              onChange={(event) => set("seoTitle", event.target.value)}
              maxLength={160}
            />
            <FieldError message={fieldErrors.seoTitle} />
          </div>
          <div className="form-field form-field-full">
            <label htmlFor="service-seo-description">SEO description</label>
            <textarea
              id="service-seo-description"
              className="textarea textarea-sm"
              value={form.seoDescription}
              onChange={(event) => set("seoDescription", event.target.value)}
              maxLength={320}
            />
            <FieldError message={fieldErrors.seoDescription} />
          </div>
        </div>
      </section>

      <div className="editor-actions">
        <div className="admin-inline-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving…" : serviceId ? "Save changes" : "Create service"}
          </button>
          <Link href="/admin/services" className="btn btn-secondary">
            Cancel
          </Link>
          {serviceId && initial?.status === "published" ? (
            <Link href={`/services/${initial.slug}`} className="btn btn-ghost" target="_blank">
              View public page
            </Link>
          ) : null}
          {serviceId && initial && initial.status !== "published" ? (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => setDeleteOpen(true)}
            >
              Delete service
            </button>
          ) : null}
        </div>
        <span className="small muted">
          {initial ? (
            <>
              <StatusBadge status={initial.status} /> Updated {formatDateTime(initial.updatedAt)}
            </>
          ) : (
            "New service · saved as draft unless you choose otherwise"
          )}
        </span>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this service?"
        confirmLabel="Delete service"
        danger
        onClose={() => setDeleteOpen(false)}
        onConfirm={async () => {
          if (!serviceId) return;
          await save<{ deleted: boolean }>(
            `/admin/services/${encodeURIComponent(serviceId)}`,
            "DELETE",
            undefined,
            true,
          );
          router.push("/admin/services");
        }}
      >
        The service and its links to projects are removed permanently. Published services must be
        unpublished or archived first.
      </ConfirmDialog>
    </form>
  );
}

export function ServiceEditor({ serviceId }: { serviceId?: string }) {
  const query = useAdminQuery<Service>(
    serviceId ? `/admin/services/${encodeURIComponent(serviceId)}` : null,
  );
  if (serviceId && query.loading && !query.data) {
    return (
      <>
        <PageHead title="Edit service" />
        <LoadingState label="Loading service…" />
      </>
    );
  }
  if (serviceId && query.error && !query.data) {
    return (
      <>
        <PageHead title="Edit service" />
        <ErrorNotice message={query.error} onRetry={query.reload} />
        <Link href="/admin/services" className="text-link">
          Back to services
        </Link>
      </>
    );
  }
  const service = query.data ?? null;
  return (
    <>
      <PageHead
        title={service ? `Edit service: ${service.name}` : "New service"}
        description={
          service
            ? `Slug /services/${service.slug}. Edit service content, animation scene and publication state.`
            : "Create a service page. The canonical ten services can be edited at any time."
        }
        actions={
          <Link href="/admin/services" className="btn btn-secondary btn-sm">
            Back to services
          </Link>
        }
      />
      <ServiceFormFields
        key={service?.id ?? "new"}
        serviceId={serviceId ?? null}
        initial={service}
      />
    </>
  );
}
