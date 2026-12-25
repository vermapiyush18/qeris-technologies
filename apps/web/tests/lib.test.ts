import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiFetch, getFieldErrors } from "@/lib/api";
import { serializeJsonLd } from "@/components/site/JsonLd";
import { resolveMediaUrl, formatBytes, formatDate, formatDateTime, initials } from "@/lib/format";
import { canonicalServiceDetail, canonicalServiceSummaries } from "@/lib/canonical";
import { safeReturnPath } from "@/lib/safe-path";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("serializeJsonLd", () => {
  it("escapes script-breaking characters and line separators", () => {
    const serialized = serializeJsonLd({
      title: "</script><script>alert(1)</script> & more",
      note: "line\u2028separator\u2029here",
    });
    expect(serialized).not.toContain("</script>");
    expect(serialized).not.toContain("<script>");
    expect(serialized).toContain("\\u003c/script\\u003e");
    expect(serialized).toContain("\\u0026");
    expect(serialized).toContain("\\u2028");
    expect(serialized).toContain("\\u2029");
    expect(JSON.parse(serialized)).toEqual({
      title: "</script><script>alert(1)</script> & more",
      note: "line\u2028separator\u2029here",
    });
  });
});

describe("format helpers", () => {
  it("resolves API-relative media paths against the Worker origin", () => {
    expect(resolveMediaUrl("/api/v1/media/abc/file")).toMatch(
      /^http:\/\/localhost:8787\/api\/v1\/media\/abc\/file$/,
    );
    expect(resolveMediaUrl("https://cdn.example.test/a.webp")).toBe("https://cdn.example.test/a.webp");
    expect(resolveMediaUrl("")).toBeNull();
    expect(resolveMediaUrl(null)).toBeNull();
  });

  it("formats bytes, dates and initials defensively", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5.00 MB");
    expect(formatDate("2026-12-23T10:00:00.000Z")).toBe("23 December 2026");
    expect(formatDate("not-a-date")).toBe("");
    expect(formatDateTime(null)).toBe("—");
    expect(formatDateTime("2026-12-23T10:05:00.000Z")).toContain("23 Dec 2026");
    expect(initials("Asha Rao")).toBe("AR");
    expect(initials("")).toBe("?");
  });
});

describe("apiFetch", () => {
  it("returns the data envelope and sends auth, idempotency and JSON headers", async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({ data: { ok: true }, meta: { total: 1, limit: 20, offset: 0 } }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const envelope = await apiFetch<{ ok: boolean }>("https://api.example.test", "/me", {
      method: "POST",
      body: { displayName: "Asha" },
      token: "token-123",
      idempotencyKey: "key-123",
    });

    expect(envelope.data).toEqual({ ok: true });
    expect(envelope.meta).toEqual({ total: 1, limit: 20, offset: 0 });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.example.test/api/v1/me");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer token-123");
    expect((init.headers as Record<string, string>)["Idempotency-Key"]).toBe("key-123");
    expect(init.body).toBe(JSON.stringify({ displayName: "Asha" }));
  });

  it("throws a typed ApiError with field details from an error envelope", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Check the highlighted fields.",
              details: {
                email: ["Enter a valid email address."],
                nested: { field: "Nested error" },
                projectDescription: "Too short.",
              },
              requestId: "req-123",
            },
          },
          400,
        ),
      ),
    );

    await expect(apiFetch("https://api.example.test", "/enquiries", { method: "POST", body: {} })).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Check the highlighted fields.",
      requestId: "req-123",
    });

    try {
      await apiFetch("https://api.example.test", "/enquiries", { method: "POST", body: {} });
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect(getFieldErrors(error)).toEqual({
        email: "Enter a valid email address.",
        nested: "Nested error",
        projectDescription: "Too short.",
      });
    }
  });

  it("wraps network failures in a NETWORK_ERROR ApiError", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    await expect(apiFetch("https://api.example.test", "/health")).rejects.toMatchObject({
      status: 0,
      code: "NETWORK_ERROR",
    });
  });
});

describe("canonical services fallback", () => {
  it("contains exactly the ten canonical services with unique slugs and animation keys", () => {
    const summaries = canonicalServiceSummaries();
    expect(summaries).toHaveLength(10);
    expect(new Set(summaries.map((item) => item.slug)).size).toBe(10);
    expect(new Set(summaries.map((item) => item.animationKey)).size).toBe(10);
    const detail = canonicalServiceDetail("api-cloud-integration");
    expect(detail?.animationKey).toBe("api-roundtrip");
    expect(detail?.status).toBe("published");
    expect(canonicalServiceDetail("not-a-service")).toBeNull();
  });
});

describe("safeReturnPath", () => {
  it("keeps ordinary same-origin paths with query and hash", () => {
    expect(safeReturnPath("/admin/enquiries?status=new#top")).toBe(
      "/admin/enquiries?status=new#top",
    );
    expect(safeReturnPath("/account")).toBe("/account");
  });

  it("rejects absolute URLs, protocol-relative URLs and backslash bypasses", () => {
    for (const value of [
      "https://evil.example/",
      "//evil.example/",
      "/\\evil.example",
      "/%5Cevil.example",
      "/\t/evil.example",
      "javascript:alert(1)",
      "",
      null,
      undefined,
    ]) {
      expect(safeReturnPath(value)).toBe("/account");
    }
  });
});
