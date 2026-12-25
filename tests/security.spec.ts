import { expect, test } from "@playwright/test";
import { API_ORIGIN } from "./helpers";

test.describe("security, privacy and public metadata", () => {
  test("API responses carry security headers, request ids and no-store caching", async ({
    request,
  }) => {
    const response = await request.get(`${API_ORIGIN}/api/v1/health`);
    expect(response.status()).toBe(200);
    expect(response.headers()["x-content-type-options"]).toBe("nosniff");
    expect(response.headers()["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(response.headers()["x-frame-options"]).toBe("DENY");
    expect(response.headers()["permissions-policy"]).toContain("camera=()");
    expect(response.headers()["cache-control"]).toBe("no-store");
    expect(response.headers()["x-request-id"]).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
  });

  test("Next responses set defense-in-depth headers including a report-only CSP", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    const headers = response!.headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["permissions-policy"]).toContain("geolocation=()");
    expect(headers["content-security-policy-report-only"]).toContain("default-src 'self'");
    expect(headers["content-security-policy-report-only"]).toContain("object-src 'none'");
    expect(headers["x-powered-by"]).toBeUndefined();
  });

  test("CORS allows only configured origins and rejects cross-origin mutations", async ({
    request,
  }) => {
    const allowed = await request.get(`${API_ORIGIN}/api/v1/health`, {
      headers: { Origin: "http://localhost:3000" },
    });
    expect(allowed.headers()["access-control-allow-origin"]).toBe("http://localhost:3000");
    expect(allowed.headers()["access-control-expose-headers"]).toContain("Retry-After");

    const preflight = await request.fetch(`${API_ORIGIN}/api/v1/enquiries`, {
      method: "OPTIONS",
      headers: { Origin: "http://localhost:3000" },
    });
    expect(preflight.status()).toBe(204);
    expect(preflight.headers()["access-control-allow-origin"]).toBe("http://localhost:3000");
    expect(preflight.headers()["access-control-allow-headers"]).toBe(
      "Authorization, Content-Type, Idempotency-Key",
    );

    const evilMutation = await request.fetch(`${API_ORIGIN}/api/v1/enquiries`, {
      method: "POST",
      headers: { Origin: "https://evil.example", "Content-Type": "application/json" },
      data: {},
    });
    expect(evilMutation.status()).toBe(403);
    expect(evilMutation.headers()["access-control-allow-origin"]).toBeUndefined();
    const evilBody = (await evilMutation.json()) as {
      error: { code: string; requestId: string };
    };
    expect(evilBody.error.code).toBe("ORIGIN_NOT_ALLOWED");
    expect(evilBody.error.requestId).toBe(evilMutation.headers()["x-request-id"]);
  });

  test("private admin API routes reject anonymous and forged-token requests", async ({ request }) => {
    const paths = [
      "/api/v1/admin/overview",
      "/api/v1/admin/enquiries",
      "/api/v1/admin/enquiries/anything",
      "/api/v1/admin/settings",
      "/api/v1/admin/audit",
      "/api/v1/admin/projects",
      "/api/v1/admin/services",
      "/api/v1/admin/articles",
      "/api/v1/admin/team",
      "/api/v1/admin/testimonials",
      "/api/v1/admin/media",
    ];
    for (const path of paths) {
      const anonymous = await request.get(`${API_ORIGIN}${path}`);
      expect(anonymous.status(), path).toBe(401);
      const body = (await anonymous.json()) as { error: { code: string; requestId: string } };
      expect(body.error.code).toBe("UNAUTHENTICATED");
      expect(JSON.stringify(body)).not.toContain("stack");

      const forged = await request.get(`${API_ORIGIN}${path}`, {
        headers: { Authorization: "Bearer forged.jwt.value" },
      });
      expect(forged.status(), `${path} forged`).toBe(503);
      const forgedBody = (await forged.json()) as { error: { code: string } };
      expect(forgedBody.error.code).toBe("AUTH_NOT_CONFIGURED");
    }

    const malformed = await request.post(`${API_ORIGIN}/api/v1/enquiries`, {
      headers: { "Content-Type": "application/json" },
      data: { unexpected: "field" },
    });
    expect(malformed.status()).toBe(400);
    const malformedBody = (await malformed.json()) as {
      error: { code: string; message: string; requestId: string };
    };
    expect(malformedBody.error.code).toBe("VALIDATION_ERROR");
    expect(malformedBody.error.requestId).toBeTruthy();
    expect(JSON.stringify(malformedBody)).not.toContain("stack");
  });

  test("public settings expose no private fields, secrets or placeholder payment values", async ({
    request,
  }) => {
    const response = await request.get(`${API_ORIGIN}/api/v1/settings/public`);
    expect(response.status()).toBe(200);
    const text = await response.text();
    expect(text).not.toContain("private.");
    expect(text).not.toContain("enquiryNotificationEmail");
    expect(text).not.toContain("RESEND_API_KEY");
    expect(text).not.toContain("RATE_LIMIT_SALT");
    expect(text).not.toContain("TURNSTILE_SECRET_KEY");
    const body = JSON.parse(text) as {
      data: {
        branding: { companyName: string; logoUrl: string | null };
        contact: { email: string; phone: string; socials: unknown[] };
        payments: { india: unknown; international: unknown };
      };
    };
    expect(body.data.branding.companyName).toBe("[COMPANY_NAME]");
    expect(body.data.branding.logoUrl).toBeNull();
    expect(body.data.contact).toEqual({ email: "", phone: "", socials: [] });
    expect(body.data.payments).toEqual({ india: null, international: null });
  });

  test("robots.txt blocks private areas and sitemap.xml lists only public canonical content", async ({
    request,
  }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    const robotsText = await robots.text();
    for (const blocked of ["/admin", "/account", "/sign-in", "/api/"]) {
      expect(robotsText).toContain(`Disallow: ${blocked}`);
    }
    expect(robotsText).toContain("Sitemap: http://localhost:3000/sitemap.xml");
    expect(robotsText).toContain("Host: localhost:3000");
    expect(robotsText).not.toContain("Host: http://");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const xml = await sitemap.text();
    expect(xml).toContain("http://localhost:3000/");
    expect(xml).toContain("http://localhost:3000/services/web-development");
    expect(xml).toContain("http://localhost:3000/work/internal-demo-animation-study");
    expect(xml.match(/\/services\//g)?.length).toBe(10);
    expect(xml).not.toContain("/admin");
    expect(xml).not.toContain("/account");
    expect(xml).not.toContain("/sign-in");
  });

  test("search query text is escaped and never executed as HTML", async ({ page }) => {
    let dialogSeen = false;
    page.on("dialog", async (dialog) => {
      dialogSeen = true;
      await dialog.dismiss();
    });
    const payload = '<img src=x onerror="window.__xss=1"><script>window.__xss=2</script>';
    await page.goto(`/work?q=${encodeURIComponent(payload)}`);
    await expect(page.locator("main h1")).toHaveText("Work");
    await expect(page.locator("#work-q")).toHaveValue(payload);
    expect(await page.evaluate(() => (window as unknown as { __xss?: unknown }).__xss)).toBeUndefined();
    expect(dialogSeen).toBe(false);
    await expect(page.locator('main img[src="x"]')).toHaveCount(0);
    await expect(page.locator("main script")).toHaveCount(0);
  });

  test("unknown API routes and wrong methods return structured errors", async ({ request }) => {
    const notFound = await request.get(`${API_ORIGIN}/api/v1/no-such-route`);
    expect(notFound.status()).toBe(404);
    const notFoundBody = (await notFound.json()) as { error: { code: string } };
    expect(notFoundBody.error.code).toBe("NOT_FOUND");

    const wrongMethod = await request.delete(`${API_ORIGIN}/api/v1/health`);
    expect(wrongMethod.status()).toBe(405);
    const methodBody = (await wrongMethod.json()) as { error: { code: string } };
    expect(methodBody.error.code).toBe("METHOD_NOT_ALLOWED");

    const privateFile = await request.get(`${API_ORIGIN}/api/v1/media/does-not-exist/file`);
    expect(privateFile.status()).toBe(404);
  });
});
