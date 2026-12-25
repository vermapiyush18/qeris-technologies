import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleRequest } from "../src/index.js";
import type { Env } from "../src/env.js";
import {
  apiFetch,
  readJson,
  resetData,
  testEnv,
  validEnquiry,
} from "./helpers.js";

interface ErrorEnvelope {
  error: { code: string; message: string; details?: Record<string, unknown>; requestId: string };
}

interface CreateEnvelope {
  data: {
    referenceCode: string;
    createdAt: string;
    duplicate?: boolean;
    notifications: { admin: string; client: string };
  };
}

const IP_HEADERS = { "CF-Connecting-IP": "203.0.113.10" };

function enquiryRequest(
  body: Record<string, unknown>,
  env: Env = testEnv,
  headers: Record<string, string> = {},
): Promise<Response> {
  return handleRequest(
    new Request("https://api.example.test/api/v1/enquiries", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...IP_HEADERS,
        ...headers,
      },
      body: JSON.stringify(body),
    }),
    env,
  );
}

describe("POST /api/v1/enquiries", () => {
  beforeEach(async () => {
    await resetData();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("stores a valid enquiry and reports unconfigured email truthfully", async () => {
    const payload = validEnquiry();
    const response = await apiFetch("/api/v1/enquiries", {
      method: "POST",
      body: payload,
      headers: IP_HEADERS,
    });
    expect(response.status).toBe(201);
    const body = await readJson<CreateEnvelope>(response);
    expect(body.data.referenceCode).toMatch(/^ENQ-\d{8}-[A-F0-9]{4}$/);
    expect(body.data.notifications).toEqual({ admin: "not_configured", client: "not_configured" });

    const row = await testEnv.DB.prepare("SELECT * FROM enquiries WHERE reference_code = ?")
      .bind(body.data.referenceCode)
      .first<{
        full_name: string;
        email: string;
        country: string;
        service_id: string;
        service_name: string;
        budget_range: string;
        privacy_consent_at: string;
        status: string;
        submission_key: string;
        ip_hash: string | null;
        reference_links: string;
      }>();
    expect(row).toBeTruthy();
    expect(row!.full_name).toBe("Asha Rao");
    expect(row!.email).toBe("asha@example.test");
    expect(row!.country).toBe("India");
    expect(row!.service_id).toBe("svc-web-development");
    expect(row!.service_name).toBe("Website Development");
    expect(row!.budget_range).toBe("₹50,000 – ₹1,50,000 / $600 – $1,800");
    expect(row!.status).toBe("new");
    expect(row!.privacy_consent_at).toBeTruthy();
    expect(JSON.parse(row!.reference_links)).toEqual(["https://example.test/brief"]);
    expect(row!.ip_hash).toMatch(/^[a-f0-9]{64}$/);
    expect(row!.ip_hash).not.toContain("203.0.113.10");

    const activity = await testEnv.DB.prepare(
      "SELECT type, summary, detail FROM enquiry_activity ORDER BY created_at ASC, id ASC",
    ).all<{ type: string; summary: string; detail: string }>();
    expect(activity.results.map((item) => item.type).sort()).toEqual([
      "created",
      "email_admin",
      "email_client",
    ]);
    const emailRows = activity.results.filter((item) => item.type.startsWith("email_"));
    for (const item of emailRows) {
      expect(JSON.parse(item.detail).status).toBe("not_configured");
    }

    const audit = await testEnv.DB.prepare(
      "SELECT action, metadata FROM audit_logs WHERE action = 'enquiry.created'",
    ).all<{ action: string; metadata: string }>();
    expect(audit.results).toHaveLength(1);
    expect(JSON.stringify(audit.results[0]?.metadata)).not.toContain("marketing site");
  });

  it("replays the same submissionKey without creating a second enquiry", async () => {
    const payload = validEnquiry();
    const first = await apiFetch("/api/v1/enquiries", {
      method: "POST",
      body: payload,
      headers: IP_HEADERS,
    });
    expect(first.status).toBe(201);
    const firstBody = await readJson<CreateEnvelope>(first);

    const replay = await apiFetch("/api/v1/enquiries", {
      method: "POST",
      body: payload,
      headers: IP_HEADERS,
    });
    expect(replay.status).toBe(200);
    const replayBody = await readJson<CreateEnvelope>(replay);
    expect(replayBody.data.duplicate).toBe(true);
    expect(replayBody.data.referenceCode).toBe(firstBody.data.referenceCode);
    expect(replayBody.data.notifications).toEqual({
      admin: "previously_processed",
      client: "previously_processed",
    });
    const count = await testEnv.DB.prepare("SELECT COUNT(*) AS total FROM enquiries").first<{
      total: number;
    }>();
    expect(count?.total).toBe(1);
  });

  it("accepts the idempotency key header and rejects a mismatched body key", async () => {
    const payload = validEnquiry({ submissionKey: undefined });
    const key = "header-key-12345678";
    const withHeader = await apiFetch("/api/v1/enquiries", {
      method: "POST",
      body: payload,
      headers: { ...IP_HEADERS, "Idempotency-Key": key },
    });
    expect(withHeader.status).toBe(201);

    const mismatch = await apiFetch("/api/v1/enquiries", {
      method: "POST",
      body: validEnquiry({ submissionKey: "body-key-12345678" }),
      headers: { ...IP_HEADERS, "Idempotency-Key": "header-key-87654321" },
    });
    expect(mismatch.status).toBe(400);
    const error = await readJson<ErrorEnvelope>(mismatch);
    expect(error.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 409 for a similar enquiry with a different key inside ten minutes", async () => {
    const first = await apiFetch("/api/v1/enquiries", {
      method: "POST",
      body: validEnquiry(),
      headers: IP_HEADERS,
    });
    expect(first.status).toBe(201);
    const second = await apiFetch("/api/v1/enquiries", {
      method: "POST",
      body: validEnquiry(),
      headers: { "CF-Connecting-IP": "203.0.113.11" },
    });
    expect(second.status).toBe(409);
    const error = await readJson<ErrorEnvelope>(second);
    expect(error.error.code).toBe("DUPLICATE_ENQUIRY");
  });

  it("validates the exact eight fields and rejects extra keys", async () => {
    const cases: Array<[string, Record<string, unknown>, string]> = [
      ["fullName", validEnquiry({ fullName: "" }), "fullName"],
      ["email", validEnquiry({ email: "not-an-email" }), "email"],
      ["country", validEnquiry({ country: "X" }), "country"],
      ["serviceId", validEnquiry({ serviceId: "" }), "serviceId"],
      [
        "projectDescription",
        validEnquiry({ projectDescription: "too short" }),
        "projectDescription",
      ],
      ["budgetRange", validEnquiry({ budgetRange: "₹1" }), "budgetRange"],
      ["referenceLinks", validEnquiry({ referenceLinks: "javascript:alert(1)" }), "referenceLinks"],
      ["privacyConsent", validEnquiry({ privacyConsent: false }), "privacyConsent"],
      ["unknown", validEnquiry({ role: "owner" }), "_form"],
      ["formStartedAt", validEnquiry({ formStartedAt: undefined }), "formStartedAt"],
    ];
    for (const [name, payload, field] of cases) {
      const response = await apiFetch("/api/v1/enquiries", {
        method: "POST",
        body: payload,
        headers: { "CF-Connecting-IP": `198.51.100.${cases.findIndex(([n]) => n === name) + 1}` },
      });
      expect(response.status, name).toBe(400);
      const error = await readJson<ErrorEnvelope>(response);
      expect(error.error.code, name).toBe("VALIDATION_ERROR");
      expect(Object.keys(error.error.details ?? {}), name).toContain(field);
    }
  });

  it("rejects more than five reference links and unpublished services", async () => {
    const tooMany = validEnquiry({
      referenceLinks: ["a", "b", "c", "d", "e", "f"]
        .map((letter) => `https://example.test/${letter}`)
        .join("\n"),
    });
    const manyResponse = await apiFetch("/api/v1/enquiries", {
      method: "POST",
      body: tooMany,
      headers: IP_HEADERS,
    });
    expect(manyResponse.status).toBe(400);

    await testEnv.DB.prepare("UPDATE services SET status = 'draft' WHERE id = 'svc-web-development'").run();
    const draft = await apiFetch("/api/v1/enquiries", {
      method: "POST",
      body: validEnquiry(),
      headers: IP_HEADERS,
    });
    expect(draft.status).toBe(400);
    const error = await readJson<ErrorEnvelope>(draft);
    expect(error.error.details).toHaveProperty("serviceId");
  });

  it("rejects honeypot and too-fast submissions", async () => {
    const honey = await apiFetch("/api/v1/enquiries", {
      method: "POST",
      body: validEnquiry({ website: "https://spam.example.test" }),
      headers: IP_HEADERS,
    });
    expect(honey.status).toBe(400);
    const honeyError = await readJson<ErrorEnvelope>(honey);
    expect(honeyError.error.code).toBe("SPAM_SUSPECTED");

    const fast = await apiFetch("/api/v1/enquiries", {
      method: "POST",
      body: validEnquiry({ formStartedAt: Date.now() - 200 }),
      headers: { "CF-Connecting-IP": "203.0.113.12" },
    });
    expect(fast.status).toBe(400);
    const fastError = await readJson<ErrorEnvelope>(fast);
    expect(fastError.error.code).toBe("SPAM_SUSPECTED");
  });

  it("enforces the 5 per 15 minute and 20 per 24 hour buckets", async () => {
    for (let index = 0; index < 5; index += 1) {
      const response = await apiFetch("/api/v1/enquiries", {
        method: "POST",
        body: validEnquiry({
          projectDescription: `Unique project request number ${index} with enough detail to pass validation.`,
        }),
        headers: IP_HEADERS,
      });
      expect(response.status).toBe(201);
    }
    const blocked = await apiFetch("/api/v1/enquiries", {
      method: "POST",
      body: validEnquiry({
        projectDescription: "A sixth request inside the fifteen minute window should be blocked.",
      }),
      headers: IP_HEADERS,
    });
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toBeTruthy();
    const blockedError = await readJson<ErrorEnvelope>(blocked);
    expect(blockedError.error.code).toBe("RATE_LIMITED");

    // Expire only the short window to reach the daily limit without waiting.
    for (let batch = 0; batch < 3; batch += 1) {
      await testEnv.DB.prepare("UPDATE rate_limits SET expires_at = 0 WHERE bucket = 'enquiry:15m'").run();
      for (let index = 0; index < 5; index += 1) {
        const response = await apiFetch("/api/v1/enquiries", {
          method: "POST",
          body: validEnquiry({
            projectDescription: `Daily bucket request ${batch}-${index} with enough detail to pass validation.`,
          }),
          headers: IP_HEADERS,
        });
        expect(response.status).toBe(201);
      }
    }
    await testEnv.DB.prepare("UPDATE rate_limits SET expires_at = 0 WHERE bucket = 'enquiry:15m'").run();
    const dailyBlocked = await apiFetch("/api/v1/enquiries", {
      method: "POST",
      body: validEnquiry({
        projectDescription: "The twenty first request in a day should hit the daily bucket limit.",
      }),
      headers: IP_HEADERS,
    });
    expect(dailyBlocked.status).toBe(429);
  });

  it("records sent and failed email outcomes only from provider responses", async () => {
    const env: Env = {
      ...testEnv,
      RESEND_API_KEY: "re_test_key_not_real",
      EMAIL_FROM: "noreply@example.test",
      ADMIN_NOTIFICATION_EMAIL: "owner@example.test",
    };
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      expect(url).toBe("https://api.resend.com/emails");
      return new Response(JSON.stringify({ id: "email-provider-id-1" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const sent = await enquiryRequest(validEnquiry(), env);
    expect(sent.status).toBe(201);
    const sentBody = await readJson<CreateEnvelope>(sent);
    expect(sentBody.data.notifications).toEqual({ admin: "sent", client: "sent" });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const activities = await testEnv.DB.prepare(
      "SELECT type, detail FROM enquiry_activity WHERE type IN ('email_admin','email_client') ORDER BY type",
    ).all<{ type: string; detail: string }>();
    expect(activities.results).toHaveLength(2);
    for (const row of activities.results) {
      expect(JSON.parse(row.detail)).toMatchObject({
        status: "sent",
        providerId: "email-provider-id-1",
      });
    }

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("provider error", { status: 500 })),
    );
    const failed = await enquiryRequest(
      validEnquiry({
        projectDescription: "A second distinct project request that should record a failed email delivery.",
      }),
      env,
      { "CF-Connecting-IP": "203.0.113.20" },
    );
    expect(failed.status).toBe(201);
    const failedBody = await readJson<CreateEnvelope>(failed);
    expect(failedBody.data.notifications).toEqual({ admin: "failed", client: "failed" });
    const failedActivity = await testEnv.DB.prepare(
      "SELECT detail FROM enquiry_activity WHERE type = 'email_admin' ORDER BY created_at DESC LIMIT 1",
    ).first<{ detail: string }>();
    expect(JSON.parse(failedActivity!.detail)).toMatchObject({
      status: "failed",
      errorClass: "http_500",
    });
  });

  it("verifies Turnstile only when a secret is configured", async () => {
    const env: Env = { ...testEnv, TURNSTILE_SECRET_KEY: "turnstile-test-secret" };
    const missing = await enquiryRequest(validEnquiry(), env);
    expect(missing.status).toBe(400);
    const missingError = await readJson<ErrorEnvelope>(missing);
    expect(missingError.error.code).toBe("TURNSTILE_FAILED");

    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const body = new URLSearchParams(String(init?.body ?? ""));
      expect(body.get("response")).toBe("valid-token");
      expect(body.get("secret")).toBe("turnstile-test-secret");
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    const accepted = await enquiryRequest(
      validEnquiry({ turnstileToken: "valid-token" }),
      env,
    );
    expect(accepted.status).toBe(201);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
