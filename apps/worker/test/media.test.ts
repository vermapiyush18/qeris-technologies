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

interface MediaEnvelope {
  data: {
    id: string;
    objectKey: string;
    filename: string;
    contentType: string;
    sizeBytes: number;
    width: number | null;
    height: number | null;
    title: string;
    altText: string;
    category: string;
    tags: string[];
    url: string;
  };
}

const PNG_1X1 = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lK3Q6wAAAABJRU5ErkJggg==",
    "base64",
  ),
);
const PDF_MINIMAL = new TextEncoder().encode("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");

function uploadForm(bytes: Uint8Array, filename: string, type: string, fields: Record<string, string> = {}) {
  const form = new FormData();
  form.append("file", new File([bytes], filename, { type }));
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  return form;
}

describe("media upload, usage protection and public delivery", () => {
  beforeEach(async () => {
    await resetData();
  });

  it("requires an owner token for every media admin endpoint", async () => {
    const userToken = await signTestToken({ uid: "media-user", email: "media-user@example.test" });
    const anonymous = await apiFetch("/api/v1/admin/media");
    expect(anonymous.status).toBe(401);
    const forbiddenList = await apiFetch("/api/v1/admin/media", { token: userToken });
    expect(forbiddenList.status).toBe(403);
    const forbiddenUpload = await apiFetch("/api/v1/admin/media", {
      method: "POST",
      token: userToken,
      body: uploadForm(PNG_1X1, "a.png", "image/png"),
    });
    expect(forbiddenUpload.status).toBe(403);
  });

  it("uploads a valid PNG, records metadata and serves the file with safe headers", async () => {
    const owner = await ownerToken();
    const upload = await apiFetch("/api/v1/admin/media", {
      method: "POST",
      token: owner.token,
      body: uploadForm(PNG_1X1, "Cover Photo.PNG", "image/png", {
        title: "Cover photo",
        altText: "Abstract cover artwork",
        category: "projects",
        tags: "cover, hero",
      }),
    });
    expect(upload.status).toBe(201);
    const asset = (await readJson<MediaEnvelope>(upload)).data;
    expect(asset.filename).toBe("Cover Photo.PNG");
    expect(asset.contentType).toBe("image/png");
    expect(asset.width).toBe(1);
    expect(asset.height).toBe(1);
    expect(asset.sizeBytes).toBe(PNG_1X1.byteLength);
    expect(asset.title).toBe("Cover photo");
    expect(asset.altText).toBe("Abstract cover artwork");
    expect(asset.category).toBe("projects");
    expect(asset.tags).toEqual(["cover", "hero"]);
    expect(asset.url).toBe(`/api/v1/media/${asset.id}/file`);
    expect(asset.objectKey).toMatch(/^media\/\d{4}\/\d{2}\/[0-9a-f-]+\.png$/);

    const stored = await testEnv.MEDIA.get(asset.objectKey);
    expect(stored).toBeTruthy();
    expect(new Uint8Array(await stored!.arrayBuffer())).toEqual(PNG_1X1);

    const file = await apiFetch(asset.url);
    expect(file.status).toBe(200);
    expect(file.headers.get("Content-Type")).toBe("image/png");
    expect(file.headers.get("Content-Length")).toBe(String(PNG_1X1.byteLength));
    expect(file.headers.get("Cache-Control")).toBe("public, max-age=31536000, immutable");
    expect(file.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(file.headers.get("Content-Disposition")).toBe('inline; filename="Cover Photo.PNG"');
    expect(file.headers.get("ETag")).toBeTruthy();
    expect(new Uint8Array(await file.arrayBuffer())).toEqual(PNG_1X1);

    const head = await apiFetch(asset.url, { method: "HEAD" });
    expect(head.status).toBe(200);
    expect(head.headers.get("Content-Type")).toBe("image/png");
    expect(await head.text()).toBe("");

    const audit = await testEnv.DB.prepare(
      "SELECT action FROM audit_logs WHERE entity_id = ? AND action = 'media.uploaded'",
    )
      .bind(asset.id)
      .first<{ action: string }>();
    expect(audit?.action).toBe("media.uploaded");
  });

  it("accepts a PDF upload without dimensions", async () => {
    const owner = await ownerToken();
    const upload = await apiFetch("/api/v1/admin/media", {
      method: "POST",
      token: owner.token,
      body: uploadForm(PDF_MINIMAL, "brief.pdf", "application/pdf"),
    });
    expect(upload.status).toBe(201);
    const asset = (await readJson<MediaEnvelope>(upload)).data;
    expect(asset.contentType).toBe("application/pdf");
    expect(asset.width).toBeNull();
    expect(asset.height).toBeNull();
    expect(asset.category).toBe("general");
  });

  it("rejects non-multipart requests, empty files, spoofed types and oversized uploads", async () => {
    const owner = await ownerToken();

    const jsonBody = await apiFetch("/api/v1/admin/media", {
      method: "POST",
      token: owner.token,
      body: { file: "nope" },
    });
    expect(jsonBody.status).toBe(415);

    const empty = await apiFetch("/api/v1/admin/media", {
      method: "POST",
      token: owner.token,
      body: uploadForm(new Uint8Array(), "empty.png", "image/png"),
    });
    expect(empty.status).toBe(400);
    expect((await readJson<ErrorEnvelope>(empty)).error.details).toHaveProperty("file");

    const htmlSpoof = await apiFetch("/api/v1/admin/media", {
      method: "POST",
      token: owner.token,
      body: uploadForm(
        new TextEncoder().encode("<html><script>alert(1)</script></html>"),
        "logo.png",
        "image/png",
      ),
    });
    expect(htmlSpoof.status).toBe(415);
    expect((await readJson<ErrorEnvelope>(htmlSpoof)).error.code).toBe("UNSUPPORTED_MEDIA_TYPE");

    const svg = await apiFetch("/api/v1/admin/media", {
      method: "POST",
      token: owner.token,
      body: uploadForm(new TextEncoder().encode("<svg></svg>"), "icon.svg", "image/svg+xml"),
    });
    expect(svg.status).toBe(415);

    const tooLarge = new Uint8Array(5 * 1024 * 1024 + 1);
    tooLarge.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const oversized = await apiFetch("/api/v1/admin/media", {
      method: "POST",
      token: owner.token,
      body: uploadForm(tooLarge, "big.png", "image/png"),
    });
    expect(oversized.status).toBe(413);
    const count = await testEnv.DB.prepare("SELECT COUNT(*) AS total FROM media_assets").first<{
      total: number;
    }>();
    expect(count?.total).toBe(0);
  });

  it("lists, searches, filters and updates media metadata", async () => {
    const owner = await ownerToken();
    const first = (
      await readJson<MediaEnvelope>(
        await apiFetch("/api/v1/admin/media", {
          method: "POST",
          token: owner.token,
          body: uploadForm(PNG_1X1, "first.png", "image/png", {
            title: "First asset",
            category: "projects",
            tags: "alpha",
          }),
        }),
      )
    ).data;
    await apiFetch("/api/v1/admin/media", {
      method: "POST",
      token: owner.token,
      body: uploadForm(PDF_MINIMAL, "second.pdf", "application/pdf", {
        title: "Second asset",
        category: "documents",
      }),
    });

    const filtered = await readJson<{ data: Array<{ id: string }>; meta: { total: number } }>(
      await apiFetch("/api/v1/admin/media?category=projects", { token: owner.token }),
    );
    expect(filtered.meta.total).toBe(1);
    expect(filtered.data[0]?.id).toBe(first.id);

    const searched = await readJson<{ data: Array<{ id: string }>; meta: { total: number } }>(
      await apiFetch("/api/v1/admin/media?q=second", { token: owner.token }),
    );
    expect(searched.meta.total).toBe(1);

    const patch = await apiFetch(`/api/v1/admin/media/${first.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { title: "Renamed asset", altText: "Better alt", category: "brand", tags: "one, two" },
    });
    expect(patch.status).toBe(200);
    const updated = (await readJson<MediaEnvelope & { data: { references: unknown[]; usage: { published: number; drafts: number } } }>(patch)).data;
    expect(updated.title).toBe("Renamed asset");
    expect(updated.altText).toBe("Better alt");
    expect(updated.category).toBe("brand");
    expect(updated.tags).toEqual(["one", "two"]);
    expect(updated.references).toEqual([]);
    expect(updated.usage).toEqual({ published: 0, drafts: 0 });

    const invalid = await apiFetch(`/api/v1/admin/media/${first.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { title: "x", unexpected: true },
    });
    expect(invalid.status).toBe(400);

    const detail = await apiFetch(`/api/v1/admin/media/${first.id}`, { token: owner.token });
    expect(detail.status).toBe(200);
    const detailBody = await readJson<{ data: { title: string; references: unknown[] } }>(detail);
    expect(detailBody.data.title).toBe("Renamed asset");
    expect(detailBody.data.references).toEqual([]);
  });

  it("blocks deletion while published content or live settings reference the asset", async () => {
    const owner = await ownerToken();
    const asset = (
      await readJson<MediaEnvelope>(
        await apiFetch("/api/v1/admin/media", {
          method: "POST",
          token: owner.token,
          body: uploadForm(PNG_1X1, "referenced.png", "image/png", { title: "Referenced" }),
        }),
      )
    ).data;

    const created = await apiFetch("/api/v1/admin/projects", {
      method: "POST",
      token: owner.token,
      body: {
        title: "Referenced project",
        slug: "referenced-project",
        projectType: "client",
        shortDescription: "A project that uses uploaded media as its cover image.",
        coverMediaId: asset.id,
        status: "published",
        gallery: [{ mediaAssetId: asset.id, caption: "Gallery caption" }],
      },
    });
    expect(created.status).toBe(201);

    const blocked = await apiFetch(`/api/v1/admin/media/${asset.id}`, {
      method: "DELETE",
      token: owner.token,
    });
    expect(blocked.status).toBe(409);
    const blockedError = await readJson<ErrorEnvelope>(blocked);
    expect(blockedError.error.code).toBe("MEDIA_IN_USE");
    const references = blockedError.error.details?.references as Array<{
      type: string;
      title: string;
      status: string;
    }>;
    expect(references.some((ref) => ref.type === "project" && ref.title === "Referenced project")).toBe(true);

    // The public file is still available and the row was not removed.
    const stillThere = await apiFetch(asset.url);
    expect(stillThere.status).toBe(200);
    await stillThere.arrayBuffer();

    // Unpublishing leaves only draft references, which do not block deletion.
    const createdId = (await created.json() as { data: { id: string } }).data.id;
    const draft = await apiFetch(`/api/v1/admin/projects/${createdId}`, {
      method: "PATCH",
      token: owner.token,
      body: { status: "draft" },
    });
    expect(draft.status).toBe(200);

    // Add a live settings reference as well, which also blocks deletion.
    const logoPatch = await apiFetch("/api/v1/admin/settings", {
      method: "PATCH",
      token: owner.token,
      body: { "branding.logoMediaId": asset.id },
    });
    expect(logoPatch.status).toBe(200);
    const blockedBySettings = await apiFetch(`/api/v1/admin/media/${asset.id}`, {
      method: "DELETE",
      token: owner.token,
    });
    expect(blockedBySettings.status).toBe(409);
    const settingsError = await readJson<ErrorEnvelope>(blockedBySettings);
    expect(
      (settingsError.error.details?.references as Array<{ type: string }>).some(
        (ref) => ref.type === "settings",
      ),
    ).toBe(true);

    await apiFetch("/api/v1/admin/settings", {
      method: "PATCH",
      token: owner.token,
      body: { "branding.logoMediaId": "" },
    });
    const deleted = await apiFetch(`/api/v1/admin/media/${asset.id}`, {
      method: "DELETE",
      token: owner.token,
    });
    expect(deleted.status).toBe(200);
    expect((await testEnv.MEDIA.get(asset.objectKey)) ?? null).toBeNull();
    const gone = await apiFetch(asset.url);
    expect(gone.status).toBe(404);
  });

  it("returns 404 for unknown media and never serves arbitrary objects", async () => {
    const owner = await ownerToken();
    await testEnv.MEDIA.put("private/secret.txt", "not public", {
      httpMetadata: { contentType: "text/plain" },
    });
    const missing = await apiFetch("/api/v1/media/does-not-exist/file");
    expect(missing.status).toBe(404);
    expect((await readJson<ErrorEnvelope>(missing)).error.code).toBe("NOT_FOUND");

    const missingAdmin = await apiFetch("/api/v1/admin/media/does-not-exist", { token: owner.token });
    expect(missingAdmin.status).toBe(404);
  });
});
