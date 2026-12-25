import {
  enquiryListQuerySchema,
  enquiryPatchSchema,
  noteInputSchema,
  notificationRetrySchema,
  type EnquiryDetail,
  type EnquiryNote,
} from "@company/shared";
import type { Env } from "../../env.js";
import { ApiError, dataResponse } from "../../http/errors.js";
import { parseQuery, readJsonBody } from "../../http/request.js";
import type { RouteDefinition } from "../../router.js";
import { writeAudit } from "../../services/audit.js";
import {
  adminEnquiryEmail,
  clientEnquiryEmail,
  sendEmail,
  type EnquiryEmailContent,
} from "../../services/email.js";
import { getFlatSettings } from "../../services/settings.js";
import { containsText, newId, nowIso } from "../../services/utils.js";
import {
  mapEnquiry,
  mapEnquiryActivity,
  mapEnquiryNote,
  mapEnquirySummary,
  type EnquiryActivityRow,
  type EnquiryNoteRow,
  type EnquiryRow,
} from "../../services/mappers.js";
import { parseInput, requireRow } from "./helpers.js";

async function loadDetail(env: Env, id: string): Promise<EnquiryDetail> {
  const row = await requireRow<EnquiryRow>(
    env,
    "SELECT * FROM enquiries WHERE id = ?",
    id,
    "Enquiry",
  );
  const [noteRows, activityRows] = await Promise.all([
    env.DB.prepare(
      "SELECT * FROM enquiry_notes WHERE enquiry_id = ? ORDER BY created_at ASC, id ASC",
    )
      .bind(id)
      .all<EnquiryNoteRow>(),
    env.DB.prepare(
      "SELECT * FROM enquiry_activity WHERE enquiry_id = ? ORDER BY created_at ASC, id ASC",
    )
      .bind(id)
      .all<EnquiryActivityRow>(),
  ]);
  return {
    ...mapEnquiry(row),
    notes: noteRows.results.map(mapEnquiryNote),
    activity: activityRows.results.map(mapEnquiryActivity),
  };
}

async function appendActivity(
  env: Env,
  input: {
    enquiryId: string;
    type: string;
    summary: string;
    detail?: Record<string, unknown>;
    actorUserId: string | null;
  },
): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO enquiry_activity (id, enquiry_id, type, summary, detail, actor_user_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      newId(),
      input.enquiryId,
      input.type,
      input.summary,
      JSON.stringify(input.detail ?? {}),
      input.actorUserId,
      nowIso(),
    )
    .run();
}

export const enquiryAdminRoutes: RouteDefinition[] = [
  {
    method: "GET",
    path: "/api/v1/admin/enquiries",
    auth: "owner",
    handler: async ({ env, url }) => {
      const query = parseQuery(url, enquiryListQuerySchema);
      const where: string[] = [];
      const binds: unknown[] = [];

      if (query.archived === "0") where.push("archived_at IS NULL");
      if (query.archived === "1") where.push("archived_at IS NOT NULL");
      if (query.status) {
        where.push("status = ?");
        binds.push(query.status);
      }
      if (query.q) {
        where.push(
          `(${containsText("full_name")} OR ${containsText("email")} OR ${containsText("country")}
            OR ${containsText("reference_code")} OR ${containsText("service_name")}
            OR ${containsText("project_description")})`,
        );
        binds.push(query.q, query.q, query.q, query.q, query.q, query.q);
      }
      const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const totalRow = await env.DB.prepare(
        `SELECT COUNT(*) AS total FROM enquiries ${whereSql}`,
      )
        .bind(...binds)
        .first<{ total: number }>();
      const rows = await env.DB.prepare(
        `SELECT * FROM enquiries ${whereSql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      )
        .bind(...binds, query.limit, query.offset)
        .all<EnquiryRow>();
      return dataResponse(rows.results.map(mapEnquirySummary), {
        total: totalRow?.total ?? 0,
        limit: query.limit,
        offset: query.offset,
      });
    },
  },
  {
    method: "GET",
    path: "/api/v1/admin/enquiries/:id",
    auth: "owner",
    handler: async ({ env, params }) => dataResponse(await loadDetail(env, params.id!)),
  },
  {
    method: "PATCH",
    path: "/api/v1/admin/enquiries/:id",
    auth: "owner",
    handler: async ({ request, env, params, user }) => {
      const id = params.id!;
      const existing = await requireRow<EnquiryRow>(
        env,
        "SELECT * FROM enquiries WHERE id = ?",
        id,
        "Enquiry",
      );
      const raw = await readJsonBody(request, 16 * 1024);
      const input = parseInput(enquiryPatchSchema, raw);
      const now = nowIso();
      let changed = false;

      if (input.status !== undefined && input.status !== existing.status) {
        await env.DB.prepare(
          "UPDATE enquiries SET status = ?, updated_at = ? WHERE id = ?",
        )
          .bind(input.status, now, id)
          .run();
        await appendActivity(env, {
          enquiryId: id,
          type: "status_changed",
          summary: `Status changed from ${existing.status} to ${input.status}`,
          detail: { from: existing.status, to: input.status },
          actorUserId: user?.id ?? null,
        });
        changed = true;
      }

      if (input.archived !== undefined) {
        const currentlyArchived = Boolean(existing.archived_at);
        if (input.archived !== currentlyArchived) {
          await env.DB.prepare(
            "UPDATE enquiries SET archived_at = ?, updated_at = ? WHERE id = ?",
          )
            .bind(input.archived ? now : null, now, id)
            .run();
          await appendActivity(env, {
            enquiryId: id,
            type: input.archived ? "archived" : "unarchived",
            summary: input.archived ? "Enquiry archived" : "Enquiry unarchived",
            actorUserId: user?.id ?? null,
          });
          changed = true;
        }
      }

      if (changed) {
        await writeAudit(env, {
          actor: user ?? null,
          action: "enquiry.updated",
          entityType: "enquiry",
          entityId: id,
          summary: `Updated enquiry ${existing.reference_code}`,
          metadata: {
            ...(input.status !== undefined ? { status: input.status } : {}),
            ...(input.archived !== undefined ? { archived: input.archived } : {}),
          },
        });
      }
      return dataResponse(await loadDetail(env, id));
    },
  },
  {
    method: "POST",
    path: "/api/v1/admin/enquiries/:id/notes",
    auth: "owner",
    handler: async ({ request, env, params, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const id = params.id!;
      const enquiry = await requireRow<EnquiryRow>(
        env,
        "SELECT * FROM enquiries WHERE id = ?",
        id,
        "Enquiry",
      );
      const raw = await readJsonBody(request, 16 * 1024);
      const input = parseInput(noteInputSchema, raw);
      const now = nowIso();
      const noteId = newId();
      await env.DB.prepare(
        `INSERT INTO enquiry_notes (id, enquiry_id, author_user_id, body, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
        .bind(noteId, id, user.id, input.body, now, now)
        .run();
      await appendActivity(env, {
        enquiryId: id,
        type: "note_added",
        summary: "Private note added",
        detail: { noteId },
        actorUserId: user.id,
      });
      await writeAudit(env, {
        actor: user,
        action: "enquiry.note_added",
        entityType: "enquiry",
        entityId: id,
        summary: `Added a private note to enquiry ${enquiry.reference_code}`,
        metadata: { noteId },
      });
      const row = await requireRow<EnquiryNoteRow>(
        env,
        "SELECT * FROM enquiry_notes WHERE id = ?",
        noteId,
        "Note",
      );
      const note: EnquiryNote = mapEnquiryNote(row);
      return dataResponse(note, undefined, { status: 201 });
    },
  },
  {
    method: "PATCH",
    path: "/api/v1/admin/enquiries/:id/notes/:noteId",
    auth: "owner",
    handler: async ({ request, env, params, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const id = params.id!;
      const noteId = params.noteId!;
      const note = await env.DB.prepare(
        "SELECT * FROM enquiry_notes WHERE id = ? AND enquiry_id = ?",
      )
        .bind(noteId, id)
        .first<EnquiryNoteRow>();
      if (!note) throw new ApiError(404, "NOT_FOUND", "Note not found.");
      const raw = await readJsonBody(request, 16 * 1024);
      const input = parseInput(noteInputSchema, raw);
      await env.DB.prepare(
        "UPDATE enquiry_notes SET body = ?, updated_at = ? WHERE id = ?",
      )
        .bind(input.body, nowIso(), noteId)
        .run();
      await writeAudit(env, {
        actor: user,
        action: "enquiry.note_updated",
        entityType: "enquiry",
        entityId: id,
        summary: "Updated a private note",
        metadata: { noteId },
      });
      const updated = await requireRow<EnquiryNoteRow>(
        env,
        "SELECT * FROM enquiry_notes WHERE id = ?",
        noteId,
        "Note",
      );
      return dataResponse(mapEnquiryNote(updated));
    },
  },
  {
    method: "DELETE",
    path: "/api/v1/admin/enquiries/:id/notes/:noteId",
    auth: "owner",
    handler: async ({ env, params, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const id = params.id!;
      const noteId = params.noteId!;
      const result = await env.DB.prepare(
        "DELETE FROM enquiry_notes WHERE id = ? AND enquiry_id = ?",
      )
        .bind(noteId, id)
        .run();
      if (!result.meta.changes) throw new ApiError(404, "NOT_FOUND", "Note not found.");
      await writeAudit(env, {
        actor: user,
        action: "enquiry.note_deleted",
        entityType: "enquiry",
        entityId: id,
        summary: "Deleted a private note",
        metadata: { noteId },
      });
      return dataResponse({ deleted: true });
    },
  },
  {
    method: "POST",
    path: "/api/v1/admin/enquiries/:id/notifications",
    auth: "owner",
    handler: async ({ request, env, params, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const id = params.id!;
      const enquiry = await requireRow<EnquiryRow>(
        env,
        "SELECT * FROM enquiries WHERE id = ?",
        id,
        "Enquiry",
      );
      const raw = await readJsonBody(request, 16 * 1024);
      const input = parseInput(notificationRetrySchema, raw);

      const settings = await getFlatSettings(env);
      const configuredAdmin =
        typeof settings["private.enquiryNotificationEmail"] === "string"
          ? (settings["private.enquiryNotificationEmail"] as string).trim()
          : "";
      const to =
        input.recipient === "admin"
          ? configuredAdmin || (env.ADMIN_NOTIFICATION_EMAIL ?? "").trim()
          : enquiry.email;
      const origin =
        (env.WEB_ORIGINS ?? "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)[0] ?? "http://localhost:3000";
      const links: string[] = (() => {
        try {
          const parsed = JSON.parse(enquiry.reference_links) as unknown;
          return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
        } catch {
          return [];
        }
      })();
      const content: EnquiryEmailContent = {
        referenceCode: enquiry.reference_code,
        fullName: enquiry.full_name,
        email: enquiry.email,
        country: enquiry.country,
        serviceName: enquiry.service_name,
        budgetRange: enquiry.budget_range,
        projectDescription: enquiry.project_description,
        referenceLinks: links,
        adminUrl: `${origin}/admin/enquiries/${enquiry.id}`,
      };
      const template = input.recipient === "admin" ? adminEnquiryEmail(content) : clientEnquiryEmail(content);
      const result = await sendEmail(env, { to, ...template });
      const label = input.recipient === "admin" ? "Admin notification" : "Client confirmation";
      const detail: Record<string, unknown> =
        result.status === "sent"
          ? { status: "sent", providerId: result.providerId, retried: true }
          : result.status === "failed"
            ? { status: "failed", errorClass: result.errorClass, retried: true }
            : { status: "not_configured", retried: true };
      const summary =
        result.status === "sent"
          ? `${label} sent on retry`
          : result.status === "failed"
            ? `${label} failed on retry`
            : `${label} not configured`;
      await appendActivity(env, {
        enquiryId: id,
        type: input.recipient === "admin" ? "email_admin" : "email_client",
        summary,
        detail,
        actorUserId: user.id,
      });
      await writeAudit(env, {
        actor: user,
        action: "enquiry.notification_retried",
        entityType: "enquiry",
        entityId: id,
        summary: `Retried ${input.recipient} notification for ${enquiry.reference_code}`,
        metadata: { recipient: input.recipient, status: result.status },
      });
      return dataResponse({
        recipient: input.recipient,
        status: result.status,
        ...(result.providerId ? { providerId: result.providerId } : {}),
        ...(result.errorClass ? { errorClass: result.errorClass } : {}),
      });
    },
  },
];

export const enquiryAdminHelpers = { loadDetail };
