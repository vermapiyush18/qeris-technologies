import {
  ALLOWED_MEDIA_TYPES,
  MAX_MULTIPART_BYTES,
  MAX_UPLOAD_BYTES,
  mediaMetadataSchema,
  parseMediaTags,
  type MediaAsset,
  type MediaUsageReference,
} from "@company/shared";
import type { Env, UserRow } from "../env.js";
import { ApiError, validationError } from "../http/errors.js";
import { writeAudit } from "./audit.js";
import { mediaUrl, newId, nowIso, parseJson } from "./utils.js";

export interface MediaRow {
  id: string;
  object_key: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  title: string;
  alt_text: string;
  category: string;
  tags: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export function mapMediaRow(row: MediaRow, env: Env): MediaAsset {
  return {
    id: row.id,
    objectKey: row.object_key,
    filename: row.filename,
    contentType: row.content_type,
    sizeBytes: row.size_bytes,
    width: row.width,
    height: row.height,
    title: row.title,
    altText: row.alt_text,
    category: row.category,
    tags: parseJson<string[]>(row.tags, []),
    url: mediaUrl(row.id, row.object_key, env) ?? `/api/v1/media/${encodeURIComponent(row.id)}/file`,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "application/pdf": "pdf",
};

export function sniffContentType(bytes: Uint8Array): (typeof ALLOWED_MEDIA_TYPES)[number] | null {
  if (bytes.length < 8) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (png.every((byte, index) => bytes[index] === byte)) return "image/png";
  const header6 = String.fromCharCode(...bytes.slice(0, 6));
  if (header6 === "GIF87a" || header6 === "GIF89a") return "image/gif";
  if (bytes.length >= 12) {
    const riff = String.fromCharCode(...bytes.slice(0, 4));
    const webp = String.fromCharCode(...bytes.slice(8, 12));
    if (riff === "RIFF" && webp === "WEBP") return "image/webp";
  }
  if (String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-") return "application/pdf";
  return null;
}

export function sniffImageDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 10) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const contentType = sniffContentType(bytes);

  try {
    if (contentType === "image/png" && bytes.length >= 24) {
      const width = view.getUint32(16, false);
      const height = view.getUint32(20, false);
      return width > 0 && height > 0 ? { width, height } : null;
    }
    if (contentType === "image/gif") {
      const width = view.getUint16(6, true);
      const height = view.getUint16(8, true);
      return width > 0 && height > 0 ? { width, height } : null;
    }
    if (contentType === "image/webp" && bytes.length >= 30) {
      const chunk = String.fromCharCode(...bytes.slice(12, 16));
      if (chunk === "VP8X") {
        const width = 1 + (bytes[24]! | (bytes[25]! << 8) | (bytes[26]! << 16));
        const height = 1 + (bytes[27]! | (bytes[28]! << 8) | (bytes[29]! << 16));
        return width > 0 && height > 0 ? { width, height } : null;
      }
      if (chunk === "VP8 ") {
        const width = view.getUint16(26, true) & 0x3fff;
        const height = view.getUint16(28, true) & 0x3fff;
        return width > 0 && height > 0 ? { width, height } : null;
      }
      if (chunk === "VP8L") {
        const bits = view.getUint32(21, true);
        const width = (bits & 0x3fff) + 1;
        const height = ((bits >> 14) & 0x3fff) + 1;
        return width > 0 && height > 0 ? { width, height } : null;
      }
      return null;
    }
    if (contentType === "image/jpeg") {
      let offset = 2;
      while (offset + 4 <= bytes.length) {
        if (bytes[offset] !== 0xff) {
          offset += 1;
          continue;
        }
        let marker = bytes[offset + 1]!;
        while (marker === 0xff) {
          offset += 1;
          marker = bytes[offset + 1] ?? 0;
        }
        if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
          offset += 2;
          continue;
        }
        if (marker === 0xda || marker === 0xd9) break;
        if (offset + 4 > bytes.length) break;
        const length = view.getUint16(offset + 2, false);
        if (length < 2) break;
        const isSof =
          (marker >= 0xc0 && marker <= 0xc3) ||
          (marker >= 0xc5 && marker <= 0xc7) ||
          (marker >= 0xc9 && marker <= 0xcb) ||
          (marker >= 0xcd && marker <= 0xcf);
        if (isSof) {
          if (offset + 9 > bytes.length) break;
          const height = view.getUint16(offset + 5, false);
          const width = view.getUint16(offset + 7, false);
          return width > 0 && height > 0 ? { width, height } : null;
        }
        offset += 2 + length;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function safeFilename(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "upload";
  const cleaned = base.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  return (cleaned || "upload").slice(0, 255);
}

export async function uploadMedia(
  request: Request,
  env: Env,
  actor: UserRow,
): Promise<MediaAsset> {
  const declared = Number(request.headers.get("Content-Length") ?? "0");
  if (Number.isFinite(declared) && declared > MAX_MULTIPART_BYTES) {
    throw new ApiError(413, "PAYLOAD_TOO_LARGE", "Uploads are limited to 5 MiB.");
  }
  const contentType = request.headers.get("Content-Type") ?? "";
  if (!contentType.toLowerCase().includes("multipart/form-data")) {
    throw new ApiError(415, "UNSUPPORTED_MEDIA_TYPE", "Send the upload as multipart form data.");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw new ApiError(400, "VALIDATION_ERROR", "The upload form could not be read.");
  }

  const fileValue = form.get("file");
  if (
    !fileValue ||
    typeof fileValue === "string" ||
    typeof (fileValue as { arrayBuffer?: unknown }).arrayBuffer !== "function"
  ) {
    throw validationError([{ path: ["file"], message: "Choose a file to upload." }]);
  }
  const file = fileValue as File;
  if (file.size <= 0) {
    throw validationError([{ path: ["file"], message: "The file is empty." }]);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ApiError(413, "PAYLOAD_TOO_LARGE", "Uploads are limited to 5 MiB.");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.byteLength > MAX_UPLOAD_BYTES) {
    throw new ApiError(413, "PAYLOAD_TOO_LARGE", "Uploads are limited to 5 MiB.");
  }
  const detectedType = sniffContentType(bytes);
  if (!detectedType) {
    throw new ApiError(
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "Only JPEG, PNG, WebP, GIF and PDF files are accepted.",
    );
  }

  const formTitle = String(form.get("title") ?? "").trim();
  const formAlt = String(form.get("altText") ?? "").trim();
  const formCategory = String(form.get("category") ?? "").trim() || "general";
  const formTags = form.get("tags");
  const parsedTags = parseMediaTags(typeof formTags === "string" && formTags.trim() ? formTags : undefined);
  const metadataResult = mediaMetadataSchema.safeParse({
    ...(formTitle ? { title: formTitle } : {}),
    ...(formAlt ? { altText: formAlt } : {}),
    category: formCategory,
    ...(parsedTags !== undefined ? { tags: parsedTags } : {}),
  });
  if (!metadataResult.success) throw validationError(metadataResult.error.issues);
  const metadata = metadataResult.data;
  const title = metadata.title ?? "";
  const altText = metadata.altText ?? "";
  const category = metadata.category ?? "general";
  const tags = parseMediaTags(metadata.tags) ?? [];

  const dimensions = sniffImageDimensions(bytes);
  const id = newId();
  const now = nowIso();
  const date = new Date(now);
  const yyyy = String(date.getUTCFullYear());
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const objectKey = `media/${yyyy}/${mm}/${id}.${EXTENSIONS[detectedType]}`;
  const filename = safeFilename(file.name ?? "upload");

  await env.MEDIA.put(objectKey, bytes, {
    httpMetadata: { contentType: detectedType },
    customMetadata: { originalFilename: filename.slice(0, 200) },
  });

  try {
    await env.DB.prepare(
      `INSERT INTO media_assets
       (id, object_key, filename, content_type, size_bytes, width, height, title, alt_text, category, tags, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        id,
        objectKey,
        filename,
        detectedType,
        bytes.byteLength,
        dimensions?.width ?? null,
        dimensions?.height ?? null,
        title,
        altText,
        category,
        JSON.stringify(tags),
        actor.id,
        now,
        now,
      )
      .run();
  } catch (error) {
    await env.MEDIA.delete(objectKey).catch(() => undefined);
    throw error;
  }

  await writeAudit(env, {
    actor,
    action: "media.uploaded",
    entityType: "media",
    entityId: id,
    summary: `Uploaded media: ${filename}`,
    metadata: { contentType: detectedType, sizeBytes: bytes.byteLength, category },
  });

  const row = await env.DB.prepare("SELECT * FROM media_assets WHERE id = ?")
    .bind(id)
    .first<MediaRow>();
  if (!row) throw new ApiError(500, "INTERNAL_ERROR", "The uploaded media record could not be loaded.");
  return mapMediaRow(row, env);
}

export interface MediaUsage {
  published: number;
  drafts: number;
  references: MediaUsageReference[];
}

function placeholders(count: number): string {
  return new Array(count).fill("?").join(", ");
}

export async function collectMediaReferences(
  env: Env,
  ids: string[],
): Promise<Map<string, MediaUsageReference[]>> {
  const map = new Map<string, MediaUsageReference[]>();
  for (const id of ids) map.set(id, []);
  if (ids.length === 0) return map;

  const seen = new Set<string>();
  const add = (
    mediaId: string,
    type: MediaUsageReference["type"],
    id: string,
    title: string,
    status: string,
  ) => {
    const key = `${mediaId}|${type}|${id}`;
    if (seen.has(key)) return;
    seen.add(key);
    map.get(mediaId)?.push({ type, id, title, status });
  };

  const ph = placeholders(ids.length);

  const projectCovers = await env.DB.prepare(
    `SELECT id, title, status, cover_media_id AS media_id FROM projects WHERE cover_media_id IN (${ph})`,
  )
    .bind(...ids)
    .all<{ id: string; title: string; status: string; media_id: string }>();
  for (const row of projectCovers.results) {
    add(row.media_id, "project", row.id, row.title, row.status);
  }

  const projectGallery = await env.DB.prepare(
    `SELECT p.id, p.title, p.status, pm.media_asset_id AS media_id
     FROM project_media pm JOIN projects p ON p.id = pm.project_id
     WHERE pm.media_asset_id IN (${ph})`,
  )
    .bind(...ids)
    .all<{ id: string; title: string; status: string; media_id: string }>();
  for (const row of projectGallery.results) {
    add(row.media_id, "project", row.id, row.title, row.status);
  }

  const serviceHeroes = await env.DB.prepare(
    `SELECT id, name AS title, status, hero_image_media_id AS media_id FROM services WHERE hero_image_media_id IN (${ph})`,
  )
    .bind(...ids)
    .all<{ id: string; title: string; status: string; media_id: string }>();
  for (const row of serviceHeroes.results) {
    add(row.media_id, "service", row.id, row.title, row.status);
  }

  const articleCovers = await env.DB.prepare(
    `SELECT id, title, status, cover_media_id AS media_id FROM articles WHERE cover_media_id IN (${ph})`,
  )
    .bind(...ids)
    .all<{ id: string; title: string; status: string; media_id: string }>();
  for (const row of articleCovers.results) {
    add(row.media_id, "article", row.id, row.title, row.status);
  }

  const teamImages = await env.DB.prepare(
    `SELECT id, name AS title, status, image_media_id AS media_id FROM team_members WHERE image_media_id IN (${ph})`,
  )
    .bind(...ids)
    .all<{ id: string; title: string; status: string; media_id: string }>();
  for (const row of teamImages.results) {
    add(row.media_id, "team", row.id, row.title, row.status);
  }

  const testimonialAvatars = await env.DB.prepare(
    `SELECT id, author_name AS title, status, avatar_media_id AS media_id FROM testimonials WHERE avatar_media_id IN (${ph})`,
  )
    .bind(...ids)
    .all<{ id: string; title: string; status: string; media_id: string }>();
  for (const row of testimonialAvatars.results) {
    add(row.media_id, "testimonial", row.id, row.title, row.status);
  }

  const settingRows = await env.DB.prepare(
    `SELECT key, value FROM site_settings WHERE key IN ('branding.logoMediaId', 'payments.india.qrMediaId')`,
  ).all<{ key: string; value: string }>();
  for (const row of settingRows.results) {
    const value = parseJson<string>(row.value, "");
    if (typeof value === "string" && value && map.has(value)) {
      add(
        value,
        "settings",
        row.key,
        row.key === "branding.logoMediaId" ? "Branding logo" : "India payment QR",
        "live",
      );
    }
  }

  return map;
}

export async function getMediaUsageForIds(
  env: Env,
  ids: string[],
): Promise<Map<string, MediaUsage>> {
  const references = await collectMediaReferences(env, ids);
  const result = new Map<string, MediaUsage>();
  for (const id of ids) {
    const refs = references.get(id) ?? [];
    let published = 0;
    let drafts = 0;
    for (const ref of refs) {
      if (ref.status === "published" || ref.status === "live") published += 1;
      else drafts += 1;
    }
    result.set(id, { published, drafts, references: refs });
  }
  return result;
}

export async function getMediaUsage(env: Env, id: string): Promise<MediaUsage> {
  const usage = await getMediaUsageForIds(env, [id]);
  return usage.get(id) ?? { published: 0, drafts: 0, references: [] };
}
