import { describe, expect, it } from "vitest";
import { apiFetch, readJson, WEB_ORIGIN } from "./helpers.js";

interface ErrorEnvelope {
  error: { code: string; message: string; requestId: string };
}

const SECURITY_HEADER_EXPECTATIONS: Record<string, string> = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "DENY",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  "cache-control": "no-store",
};

describe("HTTP security, CORS and error envelopes", () => {
  it("adds security headers and a request id to successful and failing responses", async () => {
    const responses = [
      await apiFetch("/api/v1/health"),
      await apiFetch("/api/v1/not-a-route"),
      await apiFetch("/api/v1/admin/overview"),
    ];
    for (const response of responses) {
      for (const [header, value] of Object.entries(SECURITY_HEADER_EXPECTATIONS)) {
        expect(response.headers.get(header), header).toBe(value);
      }
      expect(response.headers.get("X-Request-Id")).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      );
    }
    const error = await readJson<ErrorEnvelope>(responses[1]!);
    expect(error.error.code).toBe("NOT_FOUND");
    expect(error.error.requestId).toBe(responses[1]!.headers.get("X-Request-Id"));

    const malformed = await apiFetch("/api/v1/services/%E0%A4%A");
    expect(malformed.status).toBe(400);
    expect((await readJson<ErrorEnvelope>(malformed)).error.code).toBe("INVALID_PATH");
  });

  it("allows listed origins and refuses unknown origins on reads, writes and preflight", async () => {
    const allowed = await apiFetch("/api/v1/health", { origin: WEB_ORIGIN });
    expect(allowed.status).toBe(200);
    expect(allowed.headers.get("Access-Control-Allow-Origin")).toBe(WEB_ORIGIN);
    expect(allowed.headers.get("Access-Control-Expose-Headers")).toContain("Retry-After");
    expect(allowed.headers.get("Vary")?.toLowerCase()).toContain("origin");

    const preview = await apiFetch("/api/v1/health", { origin: "https://preview.example.test" });
    expect(preview.headers.get("Access-Control-Allow-Origin")).toBe("https://preview.example.test");

    const disallowedRead = await apiFetch("/api/v1/health", { origin: "https://evil.example.test" });
    expect(disallowedRead.status).toBe(200);
    expect(disallowedRead.headers.get("Access-Control-Allow-Origin")).toBeNull();
    expect(disallowedRead.headers.get("Vary")?.toLowerCase()).toContain("origin");

    const disallowedWrite = await apiFetch("/api/v1/enquiries", {
      method: "POST",
      origin: "https://evil.example.test",
      body: {},
    });
    expect(disallowedWrite.status).toBe(403);
    expect((await readJson<ErrorEnvelope>(disallowedWrite)).error.code).toBe("ORIGIN_NOT_ALLOWED");

    const preflightAllowed = await apiFetch("/api/v1/enquiries", {
      method: "OPTIONS",
      origin: WEB_ORIGIN,
    });
    expect(preflightAllowed.status).toBe(204);
    expect(preflightAllowed.headers.get("Access-Control-Allow-Origin")).toBe(WEB_ORIGIN);
    expect(preflightAllowed.headers.get("Access-Control-Allow-Methods")).toBe(
      "GET,POST,PATCH,DELETE,OPTIONS",
    );
    expect(preflightAllowed.headers.get("Access-Control-Allow-Headers")).toBe(
      "Authorization, Content-Type, Idempotency-Key",
    );
    expect(preflightAllowed.headers.get("Access-Control-Max-Age")).toBe("86400");

    const preflightDisallowed = await apiFetch("/api/v1/enquiries", {
      method: "OPTIONS",
      origin: "https://evil.example.test",
    });
    expect(preflightDisallowed.status).toBe(403);
    expect(preflightDisallowed.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  it("returns 404 for unknown routes and 405 for wrong methods", async () => {
    const unknown = await apiFetch("/api/v1/does-not-exist");
    expect(unknown.status).toBe(404);
    expect((await readJson<ErrorEnvelope>(unknown)).error.code).toBe("NOT_FOUND");

    const wrongMethod = await apiFetch("/api/v1/health", { method: "POST", body: {} });
    expect(wrongMethod.status).toBe(405);
    const body = await readJson<ErrorEnvelope>(wrongMethod);
    expect(body.error.code).toBe("METHOD_NOT_ALLOWED");

    const wrongAdminMethod = await apiFetch("/api/v1/admin/overview", { method: "DELETE" });
    expect(wrongAdminMethod.status).toBe(405);
  });

  it("rejects wrong media types, malformed JSON and oversized JSON bodies", async () => {
    const wrongType = await apiFetch("/api/v1/enquiries", {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: "not-json",
    });
    expect(wrongType.status).toBe(415);
    expect((await readJson<ErrorEnvelope>(wrongType)).error.code).toBe("UNSUPPORTED_MEDIA_TYPE");

    const malformed = await apiFetch("/api/v1/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{broken",
    });
    expect(malformed.status).toBe(400);
    expect((await readJson<ErrorEnvelope>(malformed)).error.code).toBe("INVALID_JSON");

    const oversized = await apiFetch("/api/v1/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectDescription: "x".repeat(70 * 1024) }),
    });
    expect(oversized.status).toBe(413);
    expect((await readJson<ErrorEnvelope>(oversized)).error.code).toBe("PAYLOAD_TOO_LARGE");
  });
});
