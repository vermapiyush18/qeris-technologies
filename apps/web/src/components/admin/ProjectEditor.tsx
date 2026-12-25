"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  PROJECT_TYPES,
  type ProjectCategory,
  type ProjectDetail,
  type Service,
} from "@company/shared";
import { MediaField, MediaPickerDialog } from "./MediaPicker";
import { ChipEditor } from "./editors";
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
import { formatDateTime, projectTypeLabel } from "@/lib/format";

interface GalleryDraft {
  mediaAssetId: string;
  url: string;
  caption: string;
}

interface ProjectForm {
  title: string;
  slug: string;
  categoryId: string;
  projectType: string;
  shortDescription: string;
  overview: string;
  problem: string;
  solution: string;
  approach: string;
  challenges: string;
  features: string[];
  technologies: string[];
  outcomes: string[];
  coverMediaId: string;
  coverPreviewUrl: string;
  gallery: GalleryDraft[];
  videoUrl: string;
  liveUrl: string;
  repoUrl: string;
  seoTitle: string;
  seoDescription: string;
  status: string;
  featured: boolean;
  sortOrder: string;
  publishedAt: string;
  serviceIds: string[];
}

function initialForm(project: ProjectDetail | null): ProjectForm {
  if (!project) {
    return {
      title: "",
      slug: "",
      categoryId: "",
      projectType: "client",
      shortDescription: "",
      overview: "",
      problem: "",
      solution: "",
      approach: "",
      challenges: "",
      features: [],
      technologies: [],
      outcomes: [],
      coverMediaId: "",
      coverPreviewUrl: "",
      gallery: [],
      videoUrl: "",
      liveUrl: "",
      repoUrl: "",
      seoTitle: "",
      seoDescription: "",
      status: "draft",
      featured: false,
      sortOrder: "0",
      publishedAt: "",
      serviceIds: [],
    };
  }
  return {
    title: project.title,
    slug: project.slug,
    categoryId: project.categoryId ?? "",
    projectType: project.projectType,
    shortDescription: project.shortDescription,
    overview: project.overview,
    problem: project.problem,
    solution: project.solution,
    approach: project.approach,
    challenges: project.challenges,
    features: project.features,
    technologies: project.technologies,
    outcomes: project.outcomes,
    coverMediaId: project.coverMediaId ?? "",
    coverPreviewUrl: project.coverUrl ?? "",
    gallery: (project.gallery ?? []).map((item) => ({
      mediaAssetId: item.id,
      url: item.url,
      caption: item.caption,
    })),
    videoUrl: project.videoUrl ?? "",
    liveUrl: project.liveUrl ?? "",
    repoUrl: project.repoUrl ?? "",
    seoTitle: project.seoTitle,
    seoDescription: project.seoDescription,
    status: project.status,
    featured: project.featured,
    sortOrder: String(project.sortOrder),
    publishedAt: toDateTimeLocal(project.publishedAt),
    serviceIds: project.serviceIds ?? [],
  };
}

function ProjectFormFields({
  projectId,
  initial,
  categories,
  services,
}: {
  projectId: string | null;
  initial: ProjectDetail | null;
  categories: ProjectCategory[];
  services: Service[];
}) {
  const router = useRouter();
  const { saving, error, fieldErrors, clear, save } = useAdminSave();
  const [form, setForm] = useState<ProjectForm>(() => initialForm(initial));
  const [notice, setNotice] = useState<string | null>(null);
  const [galleryPickerOpen, setGalleryPickerOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const set = <K extends keyof ProjectForm>(key: K, value: ProjectForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    clear();
  };

  const applySaved = (saved: ProjectDetail) => {
    setForm(initialForm(saved));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);
    const payload = {
      title: form.title.trim(),
      slug: form.slug.trim(),
      categoryId: blankToNull(form.categoryId),
      projectType: form.projectType,
      shortDescription: form.shortDescription.trim(),
      overview: form.overview.trim(),
      problem: form.problem.trim(),
      solution: form.solution.trim(),
      approach: form.approach.trim(),
      challenges: form.challenges.trim(),
      features: form.features,
      technologies: form.technologies,
      outcomes: form.outcomes,
      coverMediaId: blankToNull(form.coverMediaId),
      gallery: form.gallery.map((item) => ({
        mediaAssetId: item.mediaAssetId,
        caption: item.caption.trim(),
      })),
      videoUrl: blankToNull(form.videoUrl),
      liveUrl: blankToNull(form.liveUrl),
      repoUrl: blankToNull(form.repoUrl),
      seoTitle: form.seoTitle.trim(),
      seoDescription: form.seoDescription.trim(),
      status: form.status,
      featured: form.featured,
      sortOrder: Number.isFinite(Number(form.sortOrder)) ? Number(form.sortOrder) : 0,
      publishedAt: fromDateTimeLocal(form.publishedAt),
      serviceIds: form.serviceIds,
    };
    const saved = projectId
      ? await save<ProjectDetail>(
          `/admin/projects/${encodeURIComponent(projectId)}`,
          "PATCH",
          payload,
        )
      : await save<ProjectDetail>("/admin/projects", "POST", payload);
    if (!saved) return;
    if (!projectId) {
      router.replace(`/admin/projects/${saved.id}`);
      return;
    }
    applySaved(saved);
    setNotice("Project saved.");
  };

  return (
    <form className="admin-form" onSubmit={submit} noValidate>
      {error ? <ErrorNotice message={error} /> : null}
      {notice ? (
        <div className="notice notice-success" role="status">
          {notice}
        </div>
      ) : null}

      <section className="form-section" aria-labelledby="project-basics-title">
        <div className="form-section-head">
          <h2 id="project-basics-title">Basics</h2>
          <p>Title, URL, category, type and publication state.</p>
        </div>
        <div className="form-grid">
          <div className="form-field form-field-full">
            <label htmlFor="project-title">
              Title <span className="required-mark">*</span>
            </label>
            <input
              id="project-title"
              className="input"
              value={form.title}
              onChange={(event) => set("title", event.target.value)}
              maxLength={160}
              required
            />
            <FieldError message={fieldErrors.title} />
          </div>
          <div className="form-field">
            <label htmlFor="project-slug">
              Slug <span className="required-mark">*</span>
            </label>
            <div className="admin-inline-actions">
              <input
                id="project-slug"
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
                onClick={() => set("slug", slugifyInput(form.title))}
                disabled={!form.title.trim()}
              >
                From title
              </button>
            </div>
            <p className="field-hint">Public URL: /work/{form.slug || "…"}</p>
            <FieldError message={fieldErrors.slug} />
          </div>
          <div className="form-field">
            <label htmlFor="project-category">Category</label>
            <select
              id="project-category"
              className="select"
              value={form.categoryId}
              onChange={(event) => set("categoryId", event.target.value)}
            >
              <option value="">No category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <FieldError message={fieldErrors.categoryId} />
          </div>
          <div className="form-field">
            <label htmlFor="project-type">
              Project type <span className="required-mark">*</span>
            </label>
            <select
              id="project-type"
              className="select"
              value={form.projectType}
              onChange={(event) => set("projectType", event.target.value)}
            >
              {PROJECT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {projectTypeLabel(type)}
                </option>
              ))}
            </select>
            <p className="field-hint">
              “Internal demo” is labelled publicly as a demonstration, never as client work.
            </p>
            <FieldError message={fieldErrors.projectType} />
          </div>
          <div className="form-field">
            <label htmlFor="project-status">Status</label>
            <select
              id="project-status"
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
            <label htmlFor="project-published-at">
              Publish date <span className="optional-mark">optional</span>
            </label>
            <input
              id="project-published-at"
              className="input"
              type="datetime-local"
              value={form.publishedAt}
              onChange={(event) => set("publishedAt", event.target.value)}
            />
            <p className="field-hint">Leave blank to stamp the current time on first publish.</p>
            <FieldError message={fieldErrors.publishedAt} />
          </div>
          <div className="form-field form-field-full">
            <label htmlFor="project-short-description">
              Short description <span className="required-mark">*</span>
            </label>
            <textarea
              id="project-short-description"
              className="textarea textarea-sm"
              value={form.shortDescription}
              onChange={(event) => set("shortDescription", event.target.value)}
              maxLength={240}
              required
            />
            <p className="field-hint">10–240 characters, also used on cards and metadata.</p>
            <FieldError message={fieldErrors.shortDescription} />
          </div>
          <div className="form-field">
            <label htmlFor="project-sort-order">Sort order</label>
            <input
              id="project-sort-order"
              className="input"
              type="number"
              min={0}
              max={100000}
              value={form.sortOrder}
              onChange={(event) => set("sortOrder", event.target.value)}
            />
            <FieldError message={fieldErrors.sortOrder} />
          </div>
          <div className="form-field" style={{ justifyContent: "end" }}>
            <div className="checkbox-field">
              <input
                id="project-featured"
                type="checkbox"
                checked={form.featured}
                onChange={(event) => set("featured", event.target.checked)}
              />
              <label htmlFor="project-featured">
                Featured project (shown in the selected-work area on the home page)
              </label>
            </div>
            <FieldError message={fieldErrors.featured} />
          </div>
        </div>
      </section>

      <section className="form-section" aria-labelledby="project-narrative-title">
        <div className="form-section-head">
          <h2 id="project-narrative-title">Case study</h2>
          <p>Every field is optional, but only state facts you can stand behind.</p>
        </div>
        <div className="form-grid">
          {(
            [
              ["overview", "Overview", "What the project is, in plain language."],
              ["problem", "Problem", "The situation or need before the work."],
              ["solution", "Solution", "What was designed and built."],
              ["approach", "Approach", "How the work was carried out."],
              ["challenges", "Challenges", "Constraints faced and how they were handled."],
            ] as const
          ).map(([key, label, hint]) => (
            <div className="form-field form-field-full" key={key}>
              <label htmlFor={`project-${key}`}>{label}</label>
              <textarea
                id={`project-${key}`}
                className="textarea"
                value={form[key]}
                onChange={(event) => set(key, event.target.value)}
                maxLength={5000}
              />
              <p className="field-hint">{hint}</p>
              <FieldError message={fieldErrors[key]} />
            </div>
          ))}
        </div>
      </section>

      <section className="form-section" aria-labelledby="project-highlights-title">
        <div className="form-section-head">
          <h2 id="project-highlights-title">Highlights</h2>
          <p>Features, technologies and outcomes shown on the case study page.</p>
        </div>
        <div className="stack">
          <ChipEditor
            idPrefix="project-technologies"
            label="Technologies"
            values={form.technologies}
            onChange={(values) => set("technologies", values)}
          />
          <FieldError message={fieldErrors.technologies} />
          <ChipEditor
            idPrefix="project-features"
            label="Features"
            values={form.features}
            onChange={(values) => set("features", values)}
            helpText="Short feature statements, each added with Enter or comma."
          />
          <FieldError message={fieldErrors.features} />
          <ChipEditor
            idPrefix="project-outcomes"
            label="Outcomes"
            values={form.outcomes}
            onChange={(values) => set("outcomes", values)}
            helpText="Concrete outcomes only; avoid invented metrics."
          />
          <FieldError message={fieldErrors.outcomes} />
        </div>
      </section>

      <section className="form-section" aria-labelledby="project-media-title">
        <div className="form-section-head">
          <h2 id="project-media-title">Media &amp; links</h2>
          <p>Pick uploaded media for the cover and gallery, and add optional live or source links.</p>
        </div>
        <div className="form-grid">
          <div className="form-field">
            <MediaField
              idPrefix="project-cover"
              label="Cover image"
              mediaId={form.coverMediaId}
              previewUrl={form.coverPreviewUrl || null}
              onChange={(id, url) => {
                setForm((current) => ({
                  ...current,
                  coverMediaId: id,
                  coverPreviewUrl: url ?? "",
                }));
                clear();
              }}
            />
            <FieldError message={fieldErrors.coverMediaId} />
          </div>
          <div className="form-field">
            <label htmlFor="project-video-url">
              Video URL <span className="optional-mark">optional</span>
            </label>
            <input
              id="project-video-url"
              className="input"
              type="url"
              value={form.videoUrl}
              onChange={(event) => set("videoUrl", event.target.value)}
              placeholder="https://…"
            />
            <FieldError message={fieldErrors.videoUrl} />
          </div>
          <div className="form-field">
            <label htmlFor="project-live-url">
              Live URL <span className="optional-mark">optional</span>
            </label>
            <input
              id="project-live-url"
              className="input"
              type="url"
              value={form.liveUrl}
              onChange={(event) => set("liveUrl", event.target.value)}
              placeholder="https://…"
            />
            <FieldError message={fieldErrors.liveUrl} />
          </div>
          <div className="form-field">
            <label htmlFor="project-repo-url">
              Repository URL <span className="optional-mark">optional</span>
            </label>
            <input
              id="project-repo-url"
              className="input"
              type="url"
              value={form.repoUrl}
              onChange={(event) => set("repoUrl", event.target.value)}
              placeholder="https://…"
            />
            <FieldError message={fieldErrors.repoUrl} />
          </div>
        </div>

        <div className="form-field form-field-full">
          <div className="form-section-head" style={{ padding: 0 }}>
            <span className="form-label">Gallery</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setGalleryPickerOpen(true)}
            >
              Add gallery image
            </button>
          </div>
          <p className="field-hint">
            Images are shown in order. Each image can appear once in the gallery.
          </p>
          {form.gallery.length === 0 ? (
            <p className="field-hint">No gallery images yet.</p>
          ) : (
            <div className="stack-sm">
              {form.gallery.map((item, index) => (
                <div className="admin-gallery-row" key={item.mediaAssetId}>
                  <div className="media-picker-field">
                    <div className="media-thumb">
                      <img src={item.url} alt="" />
                    </div>
                    <span className="small muted">
                      Image {index + 1} · {item.mediaAssetId}
                    </span>
                  </div>
                  <input
                    className="input"
                    aria-label={`Caption for gallery image ${index + 1}`}
                    placeholder="Caption (optional)"
                    maxLength={240}
                    value={item.caption}
                    onChange={(event) =>
                      set(
                        "gallery",
                        form.gallery.map((entry, entryIndex) =>
                          entryIndex === index
                            ? { ...entry, caption: event.target.value }
                            : entry,
                        ),
                      )
                    }
                  />
                  <div className="admin-inline-actions">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={index === 0}
                      onClick={() =>
                        set(
                          "gallery",
                          form.gallery.map((entry, entryIndex) => {
                            if (entryIndex === index - 1) return form.gallery[index]!;
                            if (entryIndex === index) return form.gallery[index - 1]!;
                            return entry;
                          }),
                        )
                      }
                    >
                      Move up
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        set(
                          "gallery",
                          form.gallery.filter((_, entryIndex) => entryIndex !== index),
                        )
                      }
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <FieldError message={fieldErrors.gallery} />
        </div>
      </section>

      <section className="form-section" aria-labelledby="project-services-title">
        <div className="form-section-head">
          <h2 id="project-services-title">Related services</h2>
          <p>Link this project to one or more services. Links appear on the service page.</p>
        </div>
        {services.length === 0 ? (
          <p className="small muted">No services are available to link yet.</p>
        ) : (
          <div className="admin-checkbox-list">
            {services.map((service) => (
              <div className="checkbox-field" key={service.id}>
                <input
                  id={`project-service-${service.id}`}
                  type="checkbox"
                  checked={form.serviceIds.includes(service.id)}
                  onChange={(event) =>
                    set(
                      "serviceIds",
                      event.target.checked
                        ? [...form.serviceIds, service.id]
                        : form.serviceIds.filter((id) => id !== service.id),
                    )
                  }
                />
                <label htmlFor={`project-service-${service.id}`}>{service.name}</label>
              </div>
            ))}
          </div>
        )}
        <FieldError message={fieldErrors.serviceIds} />
      </section>

      <section className="form-section" aria-labelledby="project-seo-title">
        <div className="form-section-head">
          <h2 id="project-seo-title">SEO overrides</h2>
          <p>Optional. Blank values fall back to the title and short description.</p>
        </div>
        <div className="form-grid">
          <div className="form-field form-field-full">
            <label htmlFor="project-seo-title">SEO title</label>
            <input
              id="project-seo-title"
              className="input"
              value={form.seoTitle}
              onChange={(event) => set("seoTitle", event.target.value)}
              maxLength={160}
            />
            <FieldError message={fieldErrors.seoTitle} />
          </div>
          <div className="form-field form-field-full">
            <label htmlFor="project-seo-description">SEO description</label>
            <textarea
              id="project-seo-description"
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
            {saving ? "Saving…" : projectId ? "Save changes" : "Create project"}
          </button>
          <Link href="/admin/projects" className="btn btn-secondary">
            Cancel
          </Link>
          {projectId && initial?.status === "published" ? (
            <Link href={`/work/${initial.slug}`} className="btn btn-ghost" target="_blank">
              View public page
            </Link>
          ) : null}
          {projectId && initial && initial.status !== "published" ? (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => setDeleteOpen(true)}
            >
              Delete project
            </button>
          ) : null}
        </div>
        <span className="small muted">
          {initial ? (
            <>
              <StatusBadge status={initial.status} /> Updated {formatDateTime(initial.updatedAt)}
            </>
          ) : (
            "New project · saved as draft unless you choose otherwise"
          )}
        </span>
      </div>

      <MediaPickerDialog
        open={galleryPickerOpen}
        title="Add gallery image"
        onClose={() => setGalleryPickerOpen(false)}
        onSelect={(media) => {
          if (form.gallery.some((item) => item.mediaAssetId === media.id)) {
            return;
          }
          set("gallery", [
            ...form.gallery,
            { mediaAssetId: media.id, url: media.url, caption: "" },
          ]);
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this project?"
        confirmLabel="Delete project"
        danger
        onClose={() => setDeleteOpen(false)}
        onConfirm={async () => {
          if (!projectId) return;
          await save<{ deleted: boolean }>(
            `/admin/projects/${encodeURIComponent(projectId)}`,
            "DELETE",
            undefined,
            true,
          );
          router.push("/admin/projects");
        }}
      >
        The project and its gallery links are removed permanently. This cannot be undone.
      </ConfirmDialog>
    </form>
  );
}

export function ProjectEditor({ projectId }: { projectId?: string }) {
  const projectQuery = useAdminQuery<ProjectDetail>(
    projectId ? `/admin/projects/${encodeURIComponent(projectId)}` : null,
  );
  const categoriesQuery = useAdminQuery<ProjectCategory[]>("/admin/project-categories");
  const servicesQuery = useAdminQuery<Service[]>("/admin/services?limit=100");

  if (projectId && projectQuery.loading && !projectQuery.data) {
    return (
      <>
        <PageHead title="Edit project" />
        <LoadingState label="Loading project…" />
      </>
    );
  }
  if (projectId && projectQuery.error && !projectQuery.data) {
    return (
      <>
        <PageHead title="Edit project" />
        <ErrorNotice message={projectQuery.error} onRetry={projectQuery.reload} />
        <Link href="/admin/projects" className="text-link">
          Back to projects
        </Link>
      </>
    );
  }
  if (categoriesQuery.error || servicesQuery.error) {
    const message =
      categoriesQuery.error ?? servicesQuery.error ?? "Supporting data could not be loaded.";
    return (
      <>
        <PageHead title={projectId ? "Edit project" : "New project"} />
        <ErrorNotice
          message={message}
          onRetry={() => {
            categoriesQuery.reload();
            servicesQuery.reload();
          }}
        />
        <Link href="/admin/projects" className="text-link">
          Back to projects
        </Link>
      </>
    );
  }
  const project = projectQuery.data ?? null;
  return (
    <>
      <PageHead
        title={project ? `Edit project: ${project.title}` : "New project"}
        description={
          project
            ? `Slug /work/${project.slug}. Edit the case study, media, links and publication state.`
            : "Create a case study. Nothing is public until the status is set to Published."
        }
        actions={
          <>
            {project ? (
              <Link
                href={`/admin/projects/${encodeURIComponent(project.id)}/preview`}
                className="btn btn-secondary btn-sm"
              >
                Preview draft
              </Link>
            ) : null}
            <Link href="/admin/projects" className="btn btn-secondary btn-sm">
              Back to projects
            </Link>
          </>
        }
      />
      <ProjectFormFields
        key={project?.id ?? "new"}
        projectId={projectId ?? null}
        initial={project}
        categories={categoriesQuery.data ?? []}
        services={servicesQuery.data ?? []}
      />
    </>
  );
}
