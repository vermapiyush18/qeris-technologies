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
  error: { code: string; message: string; details?: Record<string, string> };
}

interface PublicSettingsEnvelope {
  data: {
    branding: { companyName: string; tagline: string; logoMediaId: string; logoUrl: string | null };
    seo: { defaultTitle: string; defaultDescription: string };
    contact: { email: string; phone: string; socials: Array<{ label: string; url: string }> };
    payments: {
      india: null | {
        enabled: boolean;
        upiId: string;
        phonepeId: string;
        phonepeInstructions: string;
        paytmId: string;
        paytmInstructions: string;
        qrMediaId: string;
        qrUrl: string | null;
      };
      international: null | {
        enabled: boolean;
        paypalLink: string;
        paypalInstructions: string;
      };
    };
  };
}

describe("settings privacy and validation", () => {
  beforeEach(async () => {
    await resetData();
  });

  it("exposes safe defaults publicly and hides unconfigured payment methods", async () => {
    const response = await apiFetch("/api/v1/settings/public");
    expect(response.status).toBe(200);
    const body = await readJson<PublicSettingsEnvelope>(response);
    expect(body.data.branding).toEqual({
      companyName: "[COMPANY_NAME]",
      tagline: "",
      logoMediaId: "",
      logoUrl: null,
    });
    expect(body.data.contact).toEqual({ email: "", phone: "", socials: [] });
    expect(body.data.payments).toEqual({ india: null, international: null });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });

  it("lets the owner update settings, records an audit entry and maps configured payments publicly", async () => {
    const owner = await ownerToken();
    const patch = {
      "branding.companyName": "Example Studio",
      "branding.tagline": "Clear software, carefully built",
      "seo.defaultTitle": "Example Studio",
      "contact.email": "hello@example.test",
      "contact.socials": [{ label: "LinkedIn", url: "https://linkedin.com/company/example" }],
      "payments.india.enabled": true,
      "payments.india.upiId": "example@upi",
      "payments.india.phonepeId": "9999999999",
      "payments.india.phonepeInstructions": "Send payment and share the reference.",
      "payments.india.paytmId": "paytm-merchant-id",
      "payments.india.paytmInstructions": "Use the Paytm app.",
      "payments.international.enabled": true,
      "payments.international.paypalLink": "https://paypal.me/example",
      "payments.international.paypalInstructions": "Include the reference code.",
      "private.enquiryNotificationEmail": "owner-inbox@example.test",
    };
    const updated = await apiFetch("/api/v1/admin/settings", {
      method: "PATCH",
      token: owner.token,
      body: patch,
    });
    expect(updated.status).toBe(200);
    const updatedBody = await readJson<{ data: Record<string, unknown> }>(updated);
    expect(updatedBody.data["private.enquiryNotificationEmail"]).toBe("owner-inbox@example.test");

    const adminRead = await apiFetch("/api/v1/admin/settings", { token: owner.token });
    expect((await readJson<{ data: Record<string, unknown> }>(adminRead)).data["branding.companyName"]).toBe(
      "Example Studio",
    );

    const publicResponse = await apiFetch("/api/v1/settings/public");
    const publicText = await publicResponse.text();
    expect(publicText).not.toContain("owner-inbox@example.test");
    expect(publicText).not.toContain("private.enquiryNotificationEmail");
    expect(publicText).not.toContain("enquiryNotificationEmail");
    const publicBody = JSON.parse(publicText) as PublicSettingsEnvelope;
    expect(publicBody.data.branding.companyName).toBe("Example Studio");
    expect(publicBody.data.contact.email).toBe("hello@example.test");
    expect(publicBody.data.contact.socials).toEqual(patch["contact.socials"]);
    expect(publicBody.data.payments.india).toEqual({
      enabled: true,
      upiId: "example@upi",
      phonepeId: "9999999999",
      phonepeInstructions: "Send payment and share the reference.",
      paytmId: "paytm-merchant-id",
      paytmInstructions: "Use the Paytm app.",
      qrMediaId: "",
      qrUrl: null,
    });
    expect(publicBody.data.payments.international).toEqual({
      enabled: true,
      paypalLink: "https://paypal.me/example",
      paypalInstructions: "Include the reference code.",
    });

    const audit = await apiFetch("/api/v1/admin/audit?entityType=settings", { token: owner.token });
    expect(audit.status).toBe(200);
    const auditBody = await readJson<{
      data: Array<{ action: string; metadata: { keys?: string[] } }>;
    }>(audit);
    const entry = auditBody.data.find((item) => item.action === "settings.updated");
    expect(entry).toBeTruthy();
    expect(entry?.metadata.keys).toContain("private.enquiryNotificationEmail");
    // Audit metadata lists keys only, never private values.
    expect(JSON.stringify(entry)).not.toContain("owner-inbox@example.test");
  });

  it("hides enabled payment instructions until real values are present", async () => {
    const owner = await ownerToken();
    const response = await apiFetch("/api/v1/admin/settings", {
      method: "PATCH",
      token: owner.token,
      body: {
        "payments.india.enabled": true,
        "payments.india.upiId": "   ",
        "payments.international.enabled": true,
      },
    });
    expect(response.status).toBe(200);
    const settings = await readJson<PublicSettingsEnvelope>(await apiFetch("/api/v1/settings/public"));
    expect(settings.data.payments.india).toBeNull();
    expect(settings.data.payments.international).toBeNull();

    await apiFetch("/api/v1/admin/settings", {
      method: "PATCH",
      token: owner.token,
      body: { "payments.india.upiId": "example@upi", "payments.international.paypalLink": "https://paypal.me/x" },
    });
    const enabled = await readJson<PublicSettingsEnvelope>(await apiFetch("/api/v1/settings/public"));
    expect(enabled.data.payments.india?.upiId).toBe("example@upi");
    expect(enabled.data.payments.international?.paypalLink).toBe("https://paypal.me/x");

    await apiFetch("/api/v1/admin/settings", {
      method: "PATCH",
      token: owner.token,
      body: { "payments.india.enabled": false, "payments.international.enabled": false },
    });
    const disabled = await readJson<PublicSettingsEnvelope>(await apiFetch("/api/v1/settings/public"));
    expect(disabled.data.payments).toEqual({ india: null, international: null });
  });

  it("validates setting keys, types, emails and URLs strictly", async () => {
    const owner = await ownerToken();
    const invalidBodies: Array<Record<string, unknown>> = [
      {},
      { "unknown.key": "value" },
      { "contact.email": "not-an-email" },
      { "payments.international.paypalLink": "javascript:alert(1)" },
      { "contact.socials": [{ label: "Bad", url: "ftp://example.test" }] },
      { "payments.india.enabled": "yes" },
      { "branding.companyName": "" },
      { "private.enquiryNotificationEmail": "nope" },
    ];
    for (const body of invalidBodies) {
      const response = await apiFetch("/api/v1/admin/settings", {
        method: "PATCH",
        token: owner.token,
        body,
      });
      expect(response.status, JSON.stringify(body)).toBe(400);
      expect((await readJson<ErrorEnvelope>(response)).error.code).toBe("VALIDATION_ERROR");
    }
  });

  it("forbids non-owners from reading or changing settings", async () => {
    const token = await signTestToken({ uid: "settings-user", email: "user@example.test" });
    const read = await apiFetch("/api/v1/admin/settings", { token });
    expect(read.status).toBe(403);
    const write = await apiFetch("/api/v1/admin/settings", {
      method: "PATCH",
      token,
      body: { "branding.companyName": "Hijacked" },
    });
    expect(write.status).toBe(403);
    const row = await testEnv.DB.prepare("SELECT value FROM site_settings WHERE key = 'branding.companyName'").first<{
      value: string;
    }>();
    expect(JSON.parse(row!.value)).toBe("[COMPANY_NAME]");
  });

  it("never includes secret environment bindings in the public settings response", async () => {
    const envResponse = await apiFetch("/api/v1/settings/public");
    const text = await envResponse.text();
    expect(text).not.toContain("RESEND_API_KEY");
    expect(text).not.toContain("TURNSTILE_SECRET_KEY");
    expect(text).not.toContain("RATE_LIMIT_SALT");
    expect(text).not.toContain("SUPABASE");
  });
});
