import { beforeEach, describe, expect, it } from "vitest";
import {
  apiFetch,
  ownerToken,
  readJson,
  resetData,
  signTestToken,
  testEnv,
} from "./helpers.js";

interface ErrorEnvelope {
  error: { code: string; message: string; details?: Record<string, unknown> };
}

interface IdEnvelope {
  data: { id: string; [key: string]: unknown };
}

const SERVICE_SEED = {
  name: "Data Engineering",
  slug: "data-engineering",
  tagline: "Pipelines that stay understandable",
  summary: "Reliable ingestion, transformation and quality checks for reporting.",
  intro: "We design data pipelines around clear contracts, tests and ownership.",
  animationKey: "data-insight",
};

const PROJECT_SEED = {
  title: "Atlas Reporting Portal",
  slug: "atlas-reporting-portal",
  projectType: "client",
  shortDescription: "A reporting portal that brings operational metrics into one place.",
  overview: "A longer overview of the Atlas reporting project.",
  status: "draft",
};

const ARTICLE_SEED = {
  title: "Designing reliable forms",
  slug: "designing-reliable-forms",
  authorName: "Asha Rao",
  summary: "How server validation, idempotency and clear errors make enquiry forms dependable.",
  bodyMarkdown:
    "## Start with the server\n\nEvery field is validated on the server, with clear messages returned to the client.",
};

const TEAM_SEED = {
  name: "Asha Rao",
  role: "Principal Engineer",
  bio: "Builds accessible web platforms and content systems.",
  skills: ["TypeScript", "Accessibility"],
  socials: [{ label: "LinkedIn", url: "https://linkedin.com/in/example" }],
  status: "draft",
};

const TESTIMONIAL_SEED = {
  quote: "The team explained every trade-off and delivered a site we can edit ourselves.",
  authorName: "Meera Shah",
  authorRole: "Founder",
  company: "Example Co",
  consentConfirmed: true,
  status: "draft",
};

describe("admin authorization across content routes", () => {
  beforeEach(async () => {
    await resetData();
  });

  it("refuses every admin content collection to anonymous and non-owner users", async () => {
    const token = await signTestToken({ uid: "content-user", email: "content-user@example.test" });
    const paths = [
      "/api/v1/admin/projects",
      "/api/v1/admin/project-categories",
      "/api/v1/admin/services",
      "/api/v1/admin/articles",
      "/api/v1/admin/article-categories",
      "/api/v1/admin/team",
      "/api/v1/admin/testimonials",
      "/api/v1/admin/enquiries",
      "/api/v1/admin/audit",
    ];
    for (const path of paths) {
      const anonymous = await apiFetch(path);
      expect(anonymous.status, path).toBe(401);
      const forbidden = await apiFetch(path, { token });
      expect(forbidden.status, path).toBe(403);
      expect((await readJson<ErrorEnvelope>(forbidden)).error.code, path).toBe("FORBIDDEN");
    }
  });
});

describe("projects and project categories admin", () => {
  beforeEach(async () => {
    await resetData();
  });

  it("creates categories, publishes projects and exposes them on public routes", async () => {
    const owner = await ownerToken();
    const categoryRes = await apiFetch("/api/v1/admin/project-categories", {
      method: "POST",
      token: owner.token,
      body: { name: "Web Platforms", sortOrder: 10 },
    });
    expect(categoryRes.status).toBe(201);
    const categoryId = (await readJson<IdEnvelope>(categoryRes)).data.id;

    const duplicateSlug = await apiFetch("/api/v1/admin/project-categories", {
      method: "POST",
      token: owner.token,
      body: { name: "Another", slug: "web-platforms" },
    });
    expect(duplicateSlug.status).toBe(400);
    expect((await readJson<ErrorEnvelope>(duplicateSlug)).error.details).toHaveProperty("slug");

    const projectRes = await apiFetch("/api/v1/admin/projects", {
      method: "POST",
      token: owner.token,
      body: {
        ...PROJECT_SEED,
        categoryId,
        serviceIds: ["svc-web-development", "svc-ai-machine-learning"],
        technologies: ["Next.js", "Cloudflare Workers"],
        featured: true,
      },
    });
    expect(projectRes.status).toBe(201);
    const project = (await readJson<IdEnvelope>(projectRes)).data as {
      id: string;
      status: string;
      categoryName: string;
      serviceIds: string[];
      linkedServices: unknown[];
      publishedAt: string | null;
    };
    expect(project.status).toBe("draft");
    expect(project.categoryName).toBe("Web Platforms");
    expect(project.serviceIds.sort()).toEqual(["svc-ai-machine-learning", "svc-web-development"]);
    expect(project.publishedAt).toBeNull();

    // Drafts stay private on every public route.
    const draftList = await readJson<{ data: Array<{ slug: string }>; meta: { total: number } }>(
      await apiFetch("/api/v1/projects"),
    );
    expect(draftList.meta.total).toBe(0);
    const draftDetail = await apiFetch("/api/v1/projects/atlas-reporting-portal");
    expect(draftDetail.status).toBe(404);
    const draftCategories = await readJson<{ data: unknown[] }>(
      await apiFetch("/api/v1/project-categories"),
    );
    expect(draftCategories.data).toEqual([]);

    const publishRes = await apiFetch(`/api/v1/admin/projects/${project.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { status: "published" },
    });
    expect(publishRes.status).toBe(200);
    const published = (await readJson<IdEnvelope>(publishRes)).data as unknown as {
      publishedAt: string | null;
      status: string;
    };
    expect(published.status).toBe("published");
    expect(published.publishedAt).toBeTruthy();

    const publicList = await readJson<{ data: Array<{ slug: string; featured: boolean; categoryName: string }>; meta: { total: number } }>(
      await apiFetch("/api/v1/projects?featured=1&q=atlas"),
    );
    expect(publicList.meta.total).toBe(1);
    expect(publicList.data[0]).toMatchObject({
      slug: "atlas-reporting-portal",
      featured: true,
      categoryName: "Web Platforms",
    });

    const publicDetail = await readJson<{
      data: { slug: string; linkedServices: Array<{ slug: string }>; serviceIds: string[]; gallery: unknown[] };
    }>(await apiFetch("/api/v1/projects/atlas-reporting-portal"));
    expect(publicDetail.data.serviceIds).toHaveLength(2);
    expect(publicDetail.data.linkedServices.map((item) => item.slug).sort()).toEqual([
      "ai-machine-learning",
      "web-development",
    ]);
    expect(publicDetail.data.gallery).toEqual([]);

    const publicCategories = await readJson<{ data: Array<{ slug: string }> }>(
      await apiFetch("/api/v1/project-categories"),
    );
    expect(publicCategories.data.map((item) => item.slug)).toEqual(["web-platforms"]);

    const publicService = await readJson<{ data: { relatedProjects: Array<{ slug: string }> } }>(
      await apiFetch("/api/v1/services/web-development"),
    );
    expect(publicService.data.relatedProjects.map((item) => item.slug)).toContain("atlas-reporting-portal");

    const audit = await testEnv.DB.prepare(
      "SELECT action FROM audit_logs WHERE entity_id = ? ORDER BY created_at ASC, action ASC",
    )
      .bind(project.id)
      .all<{ action: string }>();
    const actions = audit.results.map((row) => row.action);
    expect(actions).toContain("project.created");
    expect(actions).toContain("project.published");
  });

  it("validates project payloads, slugs, relations and delete protections", async () => {
    const owner = await ownerToken();
    const first = await apiFetch("/api/v1/admin/projects", {
      method: "POST",
      token: owner.token,
      body: { ...PROJECT_SEED, status: "published" },
    });
    expect(first.status).toBe(201);
    const id = (await readJson<IdEnvelope>(first)).data.id;

    const duplicateSlug = await apiFetch("/api/v1/admin/projects", {
      method: "POST",
      token: owner.token,
      body: { ...PROJECT_SEED, title: "Different title" },
    });
    expect(duplicateSlug.status).toBe(400);
    expect((await readJson<ErrorEnvelope>(duplicateSlug)).error.details).toHaveProperty("slug");

    const badRelation = await apiFetch("/api/v1/admin/projects", {
      method: "POST",
      token: owner.token,
      body: {
        ...PROJECT_SEED,
        slug: "bad-relation",
        categoryId: "missing-category",
        serviceIds: ["missing-service"],
      },
    });
    expect(badRelation.status).toBe(400);
    expect((await readJson<ErrorEnvelope>(badRelation)).error.details).toHaveProperty("categoryId");

    const badService = await apiFetch("/api/v1/admin/projects", {
      method: "POST",
      token: owner.token,
      body: { ...PROJECT_SEED, slug: "bad-service", serviceIds: ["missing-service"] },
    });
    expect(badService.status).toBe(400);
    expect((await readJson<ErrorEnvelope>(badService)).error.details).toHaveProperty("serviceIds.0");

    const unsafeUrl = await apiFetch("/api/v1/admin/projects", {
      method: "POST",
      token: owner.token,
      body: { ...PROJECT_SEED, slug: "unsafe-url", liveUrl: "javascript:alert(1)" },
    });
    expect(unsafeUrl.status).toBe(400);

    const blockedDelete = await apiFetch(`/api/v1/admin/projects/${id}`, {
      method: "DELETE",
      token: owner.token,
    });
    expect(blockedDelete.status).toBe(409);
    expect((await readJson<ErrorEnvelope>(blockedDelete)).error.code).toBe("PUBLISHED_CONTENT");

    const archived = await apiFetch(`/api/v1/admin/projects/${id}`, {
      method: "PATCH",
      token: owner.token,
      body: { status: "archived" },
    });
    expect(archived.status).toBe(200);
    const deleted = await apiFetch(`/api/v1/admin/projects/${id}`, {
      method: "DELETE",
      token: owner.token,
    });
    expect(deleted.status).toBe(200);
    const missing = await apiFetch(`/api/v1/admin/projects/${id}`, { token: owner.token });
    expect(missing.status).toBe(404);
  });

  it("guards in-use categories and honours force delete", async () => {
    const owner = await ownerToken();
    const category = (
      await readJson<IdEnvelope>(
        await apiFetch("/api/v1/admin/project-categories", {
          method: "POST",
          token: owner.token,
          body: { name: "Mobile Apps" },
        }),
      )
    ).data;
    const project = (
      await readJson<IdEnvelope>(
        await apiFetch("/api/v1/admin/projects", {
          method: "POST",
          token: owner.token,
          body: { ...PROJECT_SEED, categoryId: category.id },
        }),
      )
    ).data;

    const duplicateName = await apiFetch("/api/v1/admin/project-categories", {
      method: "POST",
      token: owner.token,
      body: { name: "Mobile Apps", slug: "mobile-apps-2" },
    });
    expect(duplicateName.status).toBe(400);
    expect((await readJson<ErrorEnvelope>(duplicateName)).error.details).toHaveProperty("name");

    const inUse = await apiFetch(`/api/v1/admin/project-categories/${category.id}`, {
      method: "DELETE",
      token: owner.token,
    });
    expect(inUse.status).toBe(409);
    const inUseError = await readJson<ErrorEnvelope>(inUse);
    expect(inUseError.error.code).toBe("CATEGORY_IN_USE");
    expect(inUseError.error.details).toEqual({ projects: 1 });

    const forced = await apiFetch(`/api/v1/admin/project-categories/${category.id}?force=1`, {
      method: "DELETE",
      token: owner.token,
    });
    expect(forced.status).toBe(200);
    const detail = await readJson<{ data: { categoryId: string | null } }>(
      await apiFetch(`/api/v1/admin/projects/${project.id}`, { token: owner.token }),
    );
    expect(detail.data.categoryId).toBeNull();
  });
});

describe("services admin and public visibility", () => {
  beforeEach(async () => {
    await resetData();
  });

  it("creates, publishes, updates, reorders and deletes non-published services", async () => {
    const owner = await ownerToken();
    const created = await apiFetch("/api/v1/admin/services", {
      method: "POST",
      token: owner.token,
      body: SERVICE_SEED,
    });
    expect(created.status).toBe(201);
    const service = (await readJson<IdEnvelope>(created)).data as { id: string; status: string; publishedAt: string | null };
    expect(service.status).toBe("draft");
    expect(service.publishedAt).toBeNull();

    const publicDraft = await apiFetch("/api/v1/services/data-engineering");
    expect(publicDraft.status).toBe(404);
    const publicListDraft = await readJson<{ data: unknown[] }>(await apiFetch("/api/v1/services"));
    expect(publicListDraft.data).toHaveLength(10);

    const duplicate = await apiFetch("/api/v1/admin/services", {
      method: "POST",
      token: owner.token,
      body: { ...SERVICE_SEED, name: "Another", slug: "web-development" },
    });
    expect(duplicate.status).toBe(400);

    const badAnimation = await apiFetch("/api/v1/admin/services", {
      method: "POST",
      token: owner.token,
      body: { ...SERVICE_SEED, slug: "bad-animation", animationKey: "not-a-scene" },
    });
    expect(badAnimation.status).toBe(400);

    const published = await apiFetch(`/api/v1/admin/services/${service.id}/status`, {
      method: "PATCH",
      token: owner.token,
      body: { status: "published" },
    });
    expect(published.status).toBe(200);
    const publishedBody = (await readJson<IdEnvelope>(published)).data as unknown as {
      status: string;
      publishedAt: string | null;
    };
    expect(publishedBody.status).toBe("published");
    expect(publishedBody.publishedAt).toBeTruthy();

    const publicDetail = await apiFetch("/api/v1/services/data-engineering");
    expect(publicDetail.status).toBe(200);

    const deletedPublished = await apiFetch(`/api/v1/admin/services/${service.id}`, {
      method: "DELETE",
      token: owner.token,
    });
    expect(deletedPublished.status).toBe(409);

    const updated = await apiFetch(`/api/v1/admin/services/${service.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { tagline: "Updated tagline", technologies: ["Python", "dbt"] },
    });
    expect(updated.status).toBe(200);
    const updatedBody = (await readJson<IdEnvelope>(updated)).data as unknown as {
      tagline: string;
      technologies: string[];
    };
    expect(updatedBody.tagline).toBe("Updated tagline");
    expect(updatedBody.technologies).toEqual(["Python", "dbt"]);

    const publicIds = (
      await readJson<{ data: Array<{ id: string }> }>(await apiFetch("/api/v1/admin/services?limit=100", { token: owner.token }))
    ).data.map((item) => item.id);
    const reversed = [...publicIds].reverse();
    const invalidReorder = await apiFetch("/api/v1/admin/services/reorder", {
      method: "PATCH",
      token: owner.token,
      body: { ids: reversed.slice(1) },
    });
    expect(invalidReorder.status).toBe(400);

    const reorder = await apiFetch("/api/v1/admin/services/reorder", {
      method: "PATCH",
      token: owner.token,
      body: { ids: reversed },
    });
    expect(reorder.status).toBe(200);
    const reordered = await readJson<{ data: Array<{ id: string }> }>(reorder);
    expect(reordered.data.map((item) => item.id)).toEqual(reversed);

    const unpublish = await apiFetch(`/api/v1/admin/services/${service.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { status: "draft" },
    });
    expect(unpublish.status).toBe(200);
    const deleted = await apiFetch(`/api/v1/admin/services/${service.id}`, {
      method: "DELETE",
      token: owner.token,
    });
    expect(deleted.status).toBe(200);
    expect((await apiFetch("/api/v1/services/data-engineering")).status).toBe(404);
    expect((await readJson<{ data: unknown[] }>(await apiFetch("/api/v1/services"))).data).toHaveLength(10);
  });
});

describe("articles and article categories admin", () => {
  beforeEach(async () => {
    await resetData();
  });

  it("publishes articles with categories, related content and delete protection", async () => {
    const owner = await ownerToken();
    const category = (
      await readJson<IdEnvelope>(
        await apiFetch("/api/v1/admin/article-categories", {
          method: "POST",
          token: owner.token,
          body: { name: "Engineering" },
        }),
      )
    ).data;

    const first = await apiFetch("/api/v1/admin/articles", {
      method: "POST",
      token: owner.token,
      body: { ...ARTICLE_SEED, categoryId: category.id },
    });
    expect(first.status).toBe(201);
    const article = (await readJson<IdEnvelope>(first)).data as { id: string; status: string };
    expect(article.status).toBe("draft");

    const duplicate = await apiFetch("/api/v1/admin/articles", {
      method: "POST",
      token: owner.token,
      body: { ...ARTICLE_SEED, title: "Duplicate slug" },
    });
    expect(duplicate.status).toBe(400);

    const badCategory = await apiFetch("/api/v1/admin/articles", {
      method: "POST",
      token: owner.token,
      body: { ...ARTICLE_SEED, slug: "bad-category", categoryId: "missing-category" },
    });
    expect(badCategory.status).toBe(400);
    expect((await readJson<ErrorEnvelope>(badCategory)).error.details).toHaveProperty("categoryId");

    const badAuthor = await apiFetch("/api/v1/admin/articles", {
      method: "POST",
      token: owner.token,
      body: { ...ARTICLE_SEED, slug: "short-body", bodyMarkdown: "too short" },
    });
    expect(badAuthor.status).toBe(400);

    expect((await apiFetch("/api/v1/articles/designing-reliable-forms")).status).toBe(404);

    const second = await apiFetch("/api/v1/admin/articles", {
      method: "POST",
      token: owner.token,
      body: {
        ...ARTICLE_SEED,
        title: "Validating uploads safely",
        slug: "validating-uploads-safely",
        categoryId: category.id,
        status: "published",
      },
    });
    expect(second.status).toBe(201);

    const publish = await apiFetch(`/api/v1/admin/articles/${article.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { status: "published" },
    });
    expect(publish.status).toBe(200);

    const publicList = await readJson<{ data: Array<{ slug: string }>; meta: { total: number } }>(
      await apiFetch("/api/v1/articles?category=engineering"),
    );
    expect(publicList.meta.total).toBe(2);
    expect(publicList.data.map((item) => item.slug).sort()).toEqual([
      "designing-reliable-forms",
      "validating-uploads-safely",
    ]);

    const publicDetail = await readJson<{ data: { bodyMarkdown: string; relatedArticles: Array<{ slug: string }> } }>(
      await apiFetch("/api/v1/articles/designing-reliable-forms"),
    );
    expect(publicDetail.data.bodyMarkdown).toContain("## Start with the server");
    expect(publicDetail.data.relatedArticles.map((item) => item.slug)).toEqual([
      "validating-uploads-safely",
    ]);

    const categories = await readJson<{ data: Array<{ slug: string }> }>(
      await apiFetch("/api/v1/article-categories"),
    );
    expect(categories.data.map((item) => item.slug)).toEqual(["engineering"]);

    const deletePublished = await apiFetch(`/api/v1/admin/articles/${article.id}`, {
      method: "DELETE",
      token: owner.token,
    });
    expect(deletePublished.status).toBe(409);

    const categoryInUse = await apiFetch(`/api/v1/admin/article-categories/${category.id}`, {
      method: "DELETE",
      token: owner.token,
    });
    expect(categoryInUse.status).toBe(409);
    const forced = await apiFetch(`/api/v1/admin/article-categories/${category.id}?force=1`, {
      method: "DELETE",
      token: owner.token,
    });
    expect(forced.status).toBe(200);

    await apiFetch(`/api/v1/admin/articles/${article.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { status: "archived" },
    });
    const deleted = await apiFetch(`/api/v1/admin/articles/${article.id}`, {
      method: "DELETE",
      token: owner.token,
    });
    expect(deleted.status).toBe(200);
  });

  it("filters admin article lists by status and search query", async () => {
    const owner = await ownerToken();
    await apiFetch("/api/v1/admin/articles", {
      method: "POST",
      token: owner.token,
      body: { ...ARTICLE_SEED, status: "draft" },
    });
    await apiFetch("/api/v1/admin/articles", {
      method: "POST",
      token: owner.token,
      body: {
        ...ARTICLE_SEED,
        title: "Published handbook",
        slug: "published-handbook",
        status: "published",
      },
    });
    const published = await readJson<{ data: Array<{ slug: string }>; meta: { total: number } }>(
      await apiFetch("/api/v1/admin/articles?status=published", { token: owner.token }),
    );
    expect(published.meta.total).toBe(1);
    expect(published.data[0]?.slug).toBe("published-handbook");

    const search = await readJson<{ data: Array<{ slug: string }>; meta: { total: number } }>(
      await apiFetch("/api/v1/admin/articles?q=reliable", { token: owner.token }),
    );
    expect(search.meta.total).toBe(1);
    expect(search.data[0]?.slug).toBe("designing-reliable-forms");
  });
});

describe("team and testimonials admin", () => {
  beforeEach(async () => {
    await resetData();
  });

  it("manages team members with public visibility restricted to published records", async () => {
    const owner = await ownerToken();
    const created = await apiFetch("/api/v1/admin/team", {
      method: "POST",
      token: owner.token,
      body: TEAM_SEED,
    });
    expect(created.status).toBe(201);
    const member = (await readJson<IdEnvelope>(created)).data as { id: string; status: string };
    expect(member.status).toBe("draft");
    expect((await readJson<{ data: unknown[] }>(await apiFetch("/api/v1/team"))).data).toEqual([]);

    const badSocial = await apiFetch("/api/v1/admin/team", {
      method: "POST",
      token: owner.token,
      body: { ...TEAM_SEED, name: "Bad Social", socials: [{ label: "X", url: "javascript:alert(1)" }] },
    });
    expect(badSocial.status).toBe(400);

    const badImage = await apiFetch(`/api/v1/admin/team/${member.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { imageMediaId: "missing-media" },
    });
    expect(badImage.status).toBe(400);

    const publish = await apiFetch(`/api/v1/admin/team/${member.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { status: "published", skills: ["TypeScript", "Next.js", "Accessibility"] },
    });
    expect(publish.status).toBe(200);
    const publicTeam = await readJson<{ data: Array<{ name: string; skills: string[]; socials: unknown[] }> }>(
      await apiFetch("/api/v1/team"),
    );
    expect(publicTeam.data).toHaveLength(1);
    expect(publicTeam.data[0]).toMatchObject({
      name: "Asha Rao",
      skills: ["TypeScript", "Next.js", "Accessibility"],
    });
    expect(publicTeam.data[0]?.socials).toHaveLength(1);

    const deletePublished = await apiFetch(`/api/v1/admin/team/${member.id}`, {
      method: "DELETE",
      token: owner.token,
    });
    expect(deletePublished.status).toBe(409);

    await apiFetch(`/api/v1/admin/team/${member.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { status: "archived" },
    });
    const deleted = await apiFetch(`/api/v1/admin/team/${member.id}`, {
      method: "DELETE",
      token: owner.token,
    });
    expect(deleted.status).toBe(200);
    expect((await readJson<{ data: unknown[] }>(await apiFetch("/api/v1/team"))).data).toEqual([]);
  });

  it("requires recorded consent before publishing testimonials and validates project links", async () => {
    const owner = await ownerToken();
    const withoutConsent = await apiFetch("/api/v1/admin/testimonials", {
      method: "POST",
      token: owner.token,
      body: { ...TESTIMONIAL_SEED, status: "published", consentConfirmed: false },
    });
    expect(withoutConsent.status).toBe(400);
    expect((await readJson<ErrorEnvelope>(withoutConsent)).error.details).toHaveProperty(
      "consentConfirmed",
    );

    const draft = await apiFetch("/api/v1/admin/testimonials", {
      method: "POST",
      token: owner.token,
      body: { ...TESTIMONIAL_SEED, status: "draft", consentConfirmed: false },
    });
    expect(draft.status).toBe(201);
    const testimonial = (await readJson<IdEnvelope>(draft)).data as { id: string };
    expect((await readJson<{ data: unknown[] }>(await apiFetch("/api/v1/testimonials"))).data).toEqual(
      [],
    );

    const publishWithoutConsent = await apiFetch(`/api/v1/admin/testimonials/${testimonial.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { status: "published" },
    });
    expect(publishWithoutConsent.status).toBe(400);

    const badProject = await apiFetch(`/api/v1/admin/testimonials/${testimonial.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { projectId: "missing-project" },
    });
    expect(badProject.status).toBe(400);

    const badSource = await apiFetch(`/api/v1/admin/testimonials/${testimonial.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { sourceUrl: "javascript:alert(1)" },
    });
    expect(badSource.status).toBe(400);

    const publish = await apiFetch(`/api/v1/admin/testimonials/${testimonial.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { consentConfirmed: true, status: "published" },
    });
    expect(publish.status).toBe(200);
    const publicList = await readJson<{ data: Array<{ authorName: string; consentConfirmed: boolean }> }>(
      await apiFetch("/api/v1/testimonials"),
    );
    expect(publicList.data).toEqual([
      expect.objectContaining({ authorName: "Meera Shah", consentConfirmed: true }),
    ]);

    // A status-only PATCH on an already-consented row must not fail validation.
    const republishPartial = await apiFetch(`/api/v1/admin/testimonials/${testimonial.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { status: "published" },
    });
    expect(republishPartial.status).toBe(200);

    const withdrawConsent = await apiFetch(`/api/v1/admin/testimonials/${testimonial.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { consentConfirmed: false },
    });
    expect(withdrawConsent.status).toBe(400);

    const deletePublished = await apiFetch(`/api/v1/admin/testimonials/${testimonial.id}`, {
      method: "DELETE",
      token: owner.token,
    });
    expect(deletePublished.status).toBe(409);

    await apiFetch(`/api/v1/admin/testimonials/${testimonial.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { status: "draft" },
    });
    const deleted = await apiFetch(`/api/v1/admin/testimonials/${testimonial.id}`, {
      method: "DELETE",
      token: owner.token,
    });
    expect(deleted.status).toBe(200);
  });
});
