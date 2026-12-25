import {
  MAX_ENQUIRY_BODY_BYTES,
  MAX_MIN_FILL_MS,
  enquiryCreateSchema,
  type EnquiryCreateResult,
  type NotificationStatus,
} from "@company/shared";
import type { Env } from "../env.js";
import { ApiError, dataResponse, validationError } from "../http/errors.js";
import { readJsonBody } from "../http/request.js";
import type { RouteDefinition } from "../router.js";
import { writeAudit } from "../services/audit.js";
import {
  adminEnquiryEmail,
  clientEnquiryEmail,
  sendEmail,
  type EnquiryEmailContent,
} from "../services/email.js";
import { consumeEnquiryRateLimit } from "../services/rate-limit.js";
import { getFlatSettings } from "../services/settings.js";
import { newId, nowIso } from "../services/utils.js";
import { mapEnquiry, type EnquiryRow } from "../services/mappers.js";

interface ActivityRow {
  id: string;
  enquiry_id: string;
  type: string;
  summary: string;
  detail: string;
  actor_user_id: string | null;
  created_at: string;
}

function randomReferenceCode(): string {
  const date = new Date();
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const bytes = crypto.getRandomValues(new Uint8Array(2));
  const suffix = [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
  return `ENQ-${yyyy}${mm}${dd}-${suffix}`;
}

async function appendActivity(
  env: Env,
  enquiryId: string,
  type: "created" | "email_admin" | "email_client",
  summary: string,
  detail: Record<string, unknown>,
): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO enquiry_activity (id, enquiry_id, type, summary, detail, actor_user_id, created_at)
     VALUES (?, ?, ?, ?, ?, NULL, ?)`,
  )
    .bind(newId(), enquiryId, type, summary, JSON.stringify(detail), nowIso())
    .run();
}

async function buildReplayResponse(
  env: Env,
  existing: EnquiryRow,
): Promise<Response> {
  const activity = await env.DB.prepare(
    `SELECT * FROM enquiry_activity WHERE enquiry_id = ? AND type IN ('email_admin', 'email_client')
     ORDER BY created_at ASC, id ASC`,
  )
    .bind(existing.id)
    .all<ActivityRow>();

  const latest: Partial<Record<"email_admin" | "email_client", NotificationStatus>> = {};
  for (const row of activity.results) {
    // A stored activity row means that recipient was already processed on the
    // first request. Replays never claim a new delivery attempt.
    if (row.type === "email_admin") latest.email_admin = "previously_processed";
    if (row.type === "email_client") latest.email_client = "previously_processed";
  }

  const data: EnquiryCreateResult = {
    referenceCode: existing.reference_code,
    createdAt: existing.created_at,
    duplicate: true,
    notifications: {
      admin: latest.email_admin ?? "not_configured",
      client: latest.email_client ?? "not_configured",
    },
  };
  return dataResponse(data, undefined, { status: 200 });
}

async function verifyTurnstile(
  request: Request,
  env: Env,
  token: string | undefined,
): Promise<void> {
  const secret = (env.TURNSTILE_SECRET_KEY ?? "").trim();
  if (!secret) return;
  if (!token) {
    throw new ApiError(400, "TURNSTILE_FAILED", "Complete the verification challenge.");
  }
  let success = false;
  try {
    const body = new URLSearchParams({ secret, response: token });
    const ip = request.headers.get("CF-Connecting-IP");
    if (ip) body.set("remoteip", ip);
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(8000),
    });
    const payload = (await response.json()) as { success?: unknown };
    success = response.ok && payload.success === true;
  } catch {
    success = false;
  }
  if (!success) {
    throw new ApiError(400, "TURNSTILE_FAILED", "Complete the verification challenge.");
  }
}

async function notifyRecipient(
  env: Env,
  enquiry: EnquiryRow,
  recipient: "admin" | "client",
  to: string,
  content: EnquiryEmailContent,
  siteOrigin: string,
): Promise<NotificationStatus> {
  const template = recipient === "admin" ? adminEnquiryEmail(content) : clientEnquiryEmail(content);
  const result = await sendEmail(env, { to, ...template });
  const detail: Record<string, unknown> =
    result.status === "sent"
      ? { status: "sent", providerId: result.providerId }
      : result.status === "failed"
        ? { status: "failed", errorClass: result.errorClass }
        : { status: "not_configured" };
  const label = recipient === "admin" ? "Admin notification" : "Client confirmation";
  const summary =
    result.status === "sent"
      ? `${label} sent`
      : result.status === "failed"
        ? `${label} failed`
        : `${label} not configured`;
  await appendActivity(env, enquiry.id, `email_${recipient}`, summary, detail);
  void siteOrigin;
  return result.status;
}

export const enquiryRoutes: RouteDefinition[] = [
  {
    method: "POST",
    path: "/api/v1/enquiries",
    auth: "none",
    handler: async ({ request, env, url }) => {
      const raw = await readJsonBody(request, MAX_ENQUIRY_BODY_BYTES);
      const scan = enquiryCreateSchema.safeParse(raw);
      if (!scan.success) throw validationError(scan.error.issues);
      const input = scan.data;

      const headerKey = (request.headers.get("Idempotency-Key") ?? "").trim();
      const bodyKey = (input.submissionKey ?? "").trim();
      if (headerKey && bodyKey && headerKey !== bodyKey) {
        throw validationError([
          { path: ["submissionKey"], message: "The idempotency key does not match the header." },
        ]);
      }
      const submissionKey = bodyKey || headerKey;
      if (!submissionKey || submissionKey.length < 8 || submissionKey.length > 120) {
        throw validationError([
          { path: ["submissionKey"], message: "Provide an idempotency key between 8 and 120 characters." },
        ]);
      }

      const existing = await env.DB.prepare(
        "SELECT * FROM enquiries WHERE submission_key = ?",
      )
        .bind(submissionKey)
        .first<EnquiryRow>();
      if (existing) return buildReplayResponse(env, existing);

      if (input.website && input.website.trim().length > 0) {
        throw new ApiError(400, "SPAM_SUSPECTED", "The submission could not be accepted.");
      }
      if (typeof input.formStartedAt !== "number") {
        throw validationError([
          { path: ["formStartedAt"], message: "The form timestamp is missing." },
        ]);
      }
      const nowMs = Date.now();
      if (
        input.formStartedAt > nowMs + 60_000 ||
        nowMs - input.formStartedAt < MAX_MIN_FILL_MS
      ) {
        throw new ApiError(
          400,
          "SPAM_SUSPECTED",
          "The form was submitted too quickly. Please review your details and try again.",
        );
      }

      await verifyTurnstile(request, env, input.turnstileToken);
      const { ipHash } = await consumeEnquiryRateLimit(request, env);

      const service = await env.DB.prepare(
        "SELECT id, name FROM services WHERE id = ? AND status = 'published'",
      )
        .bind(input.serviceId)
        .first<{ id: string; name: string }>();
      if (!service) {
        throw validationError([
          { path: ["serviceId"], message: "Choose a published service." },
        ]);
      }

      const duplicateWindow = new Date(nowMs - 10 * 60 * 1000).toISOString();
      const duplicate = await env.DB.prepare(
        `SELECT id FROM enquiries
         WHERE lower(email) = lower(?) AND project_description = ? AND created_at >= ? AND submission_key != ?
         LIMIT 1`,
      )
        .bind(input.email, input.projectDescription, duplicateWindow, submissionKey)
        .first<{ id: string }>();
      if (duplicate) {
        throw new ApiError(
          409,
          "DUPLICATE_ENQUIRY",
          "A similar enquiry was sent recently. Wait a few minutes or check your email before sending it again.",
        );
      }

      const now = nowIso();
      const id = newId();
      const referenceLinks = input.referenceLinks.map((link) => link.trim());
      const enquiryValues = [
        id,
        "",
        input.fullName,
        input.email,
        input.country,
        service.id,
        service.name,
        input.projectDescription,
        input.budgetRange,
        JSON.stringify(referenceLinks),
        now,
        "new",
        submissionKey,
        ipHash,
        now,
        now,
      ];

      let referenceCode = "";
      let inserted = false;
      for (let attempt = 0; attempt < 5 && !inserted; attempt += 1) {
        referenceCode = randomReferenceCode();
        try {
          await env.DB.batch([
            env.DB.prepare(
              `INSERT INTO enquiries
               (id, reference_code, full_name, email, country, service_id, service_name, project_description,
                budget_range, reference_links, privacy_consent_at, status, submission_key, ip_hash, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            ).bind(...enquiryValues.map((value, index) => (index === 1 ? referenceCode : value))),
            env.DB.prepare(
              `INSERT INTO enquiry_activity (id, enquiry_id, type, summary, detail, actor_user_id, created_at)
               VALUES (?, ?, 'created', 'Enquiry received', ?, NULL, ?)`,
            ).bind(
              newId(),
              id,
              JSON.stringify({ referenceCode }),
              now,
            ),
          ]);
          inserted = true;
        } catch (error) {
          const message = error instanceof Error ? error.message.toLowerCase() : "";
          if (message.includes("submission_key")) {
            const raced = await env.DB.prepare(
              "SELECT * FROM enquiries WHERE submission_key = ?",
            )
              .bind(submissionKey)
              .first<EnquiryRow>();
            if (raced) return buildReplayResponse(env, raced);
          }
          if (message.includes("reference_code")) continue;
          throw error;
        }
      }
      if (!inserted) {
        throw new ApiError(500, "INTERNAL_ERROR", "Could not record the enquiry. Try again.");
      }

      const created = await env.DB.prepare("SELECT * FROM enquiries WHERE id = ?")
        .bind(id)
        .first<EnquiryRow>();
      if (!created) throw new ApiError(500, "INTERNAL_ERROR", "Could not load the recorded enquiry.");

      const settings = await getFlatSettings(env);
      const settingsAdminEmail =
        typeof settings["private.enquiryNotificationEmail"] === "string"
          ? (settings["private.enquiryNotificationEmail"] as string).trim()
          : "";
      const adminTo = settingsAdminEmail || (env.ADMIN_NOTIFICATION_EMAIL ?? "").trim();
      const siteOrigin =
        (env.WEB_ORIGINS ?? "").split(",").map((item) => item.trim()).filter(Boolean)[0] ??
        "http://localhost:3000";
      const content: EnquiryEmailContent = {
        referenceCode,
        fullName: input.fullName,
        email: input.email,
        country: input.country,
        serviceName: service.name,
        budgetRange: input.budgetRange,
        projectDescription: input.projectDescription,
        referenceLinks,
        adminUrl: `${siteOrigin}/admin/enquiries/${id}`,
      };

      const adminStatus = await notifyRecipient(env, created, "admin", adminTo, content, siteOrigin);
      const clientStatus = await notifyRecipient(env, created, "client", input.email, content, siteOrigin);

      await writeAudit(env, {
        actor: null,
        action: "enquiry.created",
        entityType: "enquiry",
        entityId: id,
        summary: `Enquiry received (${referenceCode})`,
        metadata: { serviceId: service.id },
      });

      const result: EnquiryCreateResult = {
        referenceCode,
        createdAt: now,
        notifications: { admin: adminStatus, client: clientStatus },
      };
      return dataResponse(result, undefined, { status: 201 });
    },
  },
];

export const enquiryHelpers = { mapEnquiry };
