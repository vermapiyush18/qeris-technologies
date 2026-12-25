import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleRequest } from "../src/index.js";
import type { Env } from "../src/env.js";
import {
  apiFetch,
  ownerToken,
  readJson,
  resetData,
  testEnv,
  validEnquiry,
} from "./helpers.js";

interface ErrorEnvelope {
  error: { code: string; message: string; details?: Record<string, unknown> };
}

interface EnquiryCreated {
  data: { referenceCode: string };
}

interface EnquiryListEnvelope {
  data: Array<{ id: string; referenceCode: string; status: string; archivedAt: string | null }>;
  meta: { total: number; limit: number; offset: number };
}

interface EnquiryDetailEnvelope {
  data: {
    id: string;
    referenceCode: string;
    status: string;
    archivedAt: string | null;
    projectDescription: string;
    referenceLinks: string[];
    notes: Array<{ id: string; body: string; authorUserId: string | null }>;
    activity: Array<{ type: string; summary: string; detail: Record<string, unknown> }>;
  };
}

async function createEnquiry(overrides: Record<string, unknown> = {}, ip = "203.0.113.40") {
  const response = await apiFetch("/api/v1/enquiries", {
    method: "POST",
    body: validEnquiry(overrides),
    headers: { "CF-Connecting-IP": ip },
  });
  expect(response.status).toBe(201);
  const body = await readJson<EnquiryCreated>(response);
  const row = await testEnv.DB.prepare("SELECT id FROM enquiries WHERE reference_code = ?")
    .bind(body.data.referenceCode)
    .first<{ id: string }>();
  expect(row).toBeTruthy();
  return { id: row!.id, referenceCode: body.data.referenceCode };
}

describe("admin enquiry management", () => {
  beforeEach(async () => {
    await resetData();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lists, searches and filters enquiries while keeping them owner-only", async () => {
    const owner = await ownerToken();
    const first = await createEnquiry();
    const second = await createEnquiry(
      {
        fullName: "Vikram Iyer",
        email: "vikram@example.test",
        serviceId: "svc-mobile-app-development",
        projectDescription: "We need a mobile app for field staff with offline task capture.",
      },
      "203.0.113.41",
    );

    const anonymous = await apiFetch("/api/v1/admin/enquiries");
    expect(anonymous.status).toBe(401);

    const all = await readJson<EnquiryListEnvelope>(
      await apiFetch("/api/v1/admin/enquiries", { token: owner.token }),
    );
    expect(all.meta.total).toBe(2);
    expect(all.data).toHaveLength(2);

    const search = await readJson<EnquiryListEnvelope>(
      await apiFetch("/api/v1/admin/enquiries?q=vikram", { token: owner.token }),
    );
    expect(search.meta.total).toBe(1);
    expect(search.data[0]?.id).toBe(second.id);

    const byRef = await readJson<EnquiryListEnvelope>(
      await apiFetch(`/api/v1/admin/enquiries?q=${first.referenceCode}`, { token: owner.token }),
    );
    expect(byRef.meta.total).toBe(1);
    expect(byRef.data[0]?.id).toBe(first.id);

    const byStatus = await readJson<EnquiryListEnvelope>(
      await apiFetch("/api/v1/admin/enquiries?status=contacted", { token: owner.token }),
    );
    expect(byStatus.meta.total).toBe(0);

    const invalidQuery = await apiFetch("/api/v1/admin/enquiries?limit=101", { token: owner.token });
    expect(invalidQuery.status).toBe(400);

    // Public API exposes submission only; it never lists stored enquiries.
    const publicList = await apiFetch("/api/v1/enquiries");
    expect(publicList.status).toBe(405);
    const publicBody = await publicList.text();
    expect(publicBody).not.toContain(first.referenceCode);
    expect(publicBody).not.toContain("vikram@example.test");
  });

  it("returns full private detail and updates status, archive state and activity", async () => {
    const owner = await ownerToken();
    const created = await createEnquiry();
    const detailRes = await apiFetch(`/api/v1/admin/enquiries/${created.id}`, {
      token: owner.token,
    });
    expect(detailRes.status).toBe(200);
    const detail = (await readJson<EnquiryDetailEnvelope>(detailRes)).data;
    expect(detail.projectDescription).toContain("marketing site");
    expect(detail.referenceLinks).toEqual(["https://example.test/brief"]);
    expect(detail.notes).toEqual([]);
    expect(detail.activity.map((item) => item.type)).toEqual(
      expect.arrayContaining(["created", "email_admin", "email_client"]),
    );

    const invalidPatch = await apiFetch(`/api/v1/admin/enquiries/${created.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { role: "owner" },
    });
    expect(invalidPatch.status).toBe(400);

    const emptyPatch = await apiFetch(`/api/v1/admin/enquiries/${created.id}`, {
      method: "PATCH",
      token: owner.token,
      body: {},
    });
    expect(emptyPatch.status).toBe(400);

    const updatedRes = await apiFetch(`/api/v1/admin/enquiries/${created.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { status: "in_review", archived: true },
    });
    expect(updatedRes.status).toBe(200);
    const updated = (await readJson<EnquiryDetailEnvelope>(updatedRes)).data;
    expect(updated.status).toBe("in_review");
    expect(updated.archivedAt).toBeTruthy();
    const types = updated.activity.map((item) => item.type);
    expect(types).toContain("status_changed");
    expect(types).toContain("archived");
    const statusChange = updated.activity.find((item) => item.type === "status_changed");
    expect(statusChange?.detail).toEqual({ from: "new", to: "in_review" });

    const archived = await readJson<EnquiryListEnvelope>(
      await apiFetch("/api/v1/admin/enquiries?archived=1", { token: owner.token }),
    );
    expect(archived.meta.total).toBe(1);
    const active = await readJson<EnquiryListEnvelope>(
      await apiFetch("/api/v1/admin/enquiries?archived=0", { token: owner.token }),
    );
    expect(active.meta.total).toBe(0);
    const everything = await readJson<EnquiryListEnvelope>(
      await apiFetch("/api/v1/admin/enquiries?archived=all", { token: owner.token }),
    );
    expect(everything.meta.total).toBe(1);

    const unarchived = await apiFetch(`/api/v1/admin/enquiries/${created.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { archived: false },
    });
    expect((await readJson<EnquiryDetailEnvelope>(unarchived)).data.archivedAt).toBeNull();

    const audit = await readJson<{
      data: Array<{ action: string; entityId: string | null; metadata: Record<string, unknown> }>;
      meta: { total: number; limit: number; offset: number };
    }>(
      await apiFetch(`/api/v1/admin/audit?entityType=enquiry&limit=2&offset=0`, {
        token: owner.token,
      }),
    );
    expect(audit.meta.limit).toBe(2);
    expect(audit.meta.offset).toBe(0);
    expect(audit.data.length).toBeLessThanOrEqual(2);
    expect(audit.data.every((item) => item.action.startsWith("enquiry."))).toBe(true);
    expect(audit.data.some((item) => item.action === "enquiry.updated")).toBe(true);
  });

  it("adds, edits and deletes private notes with ownership scoping", async () => {
    const owner = await ownerToken();
    const first = await createEnquiry();
    const second = await createEnquiry(
      {
        fullName: "Neha Verma",
        email: "neha@example.test",
        projectDescription: "We need a custom inventory workflow for two warehouses.",
      },
      "203.0.113.42",
    );

    const emptyNote = await apiFetch(`/api/v1/admin/enquiries/${first.id}/notes`, {
      method: "POST",
      token: owner.token,
      body: { body: "   " },
    });
    expect(emptyNote.status).toBe(400);

    const created = await apiFetch(`/api/v1/admin/enquiries/${first.id}/notes`, {
      method: "POST",
      token: owner.token,
      body: { body: "Call back after 3pm IST. Budget band looks realistic." },
    });
    expect(created.status).toBe(201);
    const note = (await readJson<{ data: { id: string; body: string; authorUserId: string } }>(created)).data;
    expect(note.authorUserId).toBe(owner.id);

    // A note id from another enquiry cannot be edited or deleted through this one.
    const wrongEnquiry = await apiFetch(`/api/v1/admin/enquiries/${second.id}/notes/${note.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { body: "Moved note" },
    });
    expect(wrongEnquiry.status).toBe(404);

    const edited = await apiFetch(`/api/v1/admin/enquiries/${first.id}/notes/${note.id}`, {
      method: "PATCH",
      token: owner.token,
      body: { body: "Call back after 4pm IST." },
    });
    expect(edited.status).toBe(200);
    expect((await readJson<{ data: { body: string } }>(edited)).data.body).toBe("Call back after 4pm IST.");

    const detail = await readJson<EnquiryDetailEnvelope>(
      await apiFetch(`/api/v1/admin/enquiries/${first.id}`, { token: owner.token }),
    );
    expect(detail.data.notes).toHaveLength(1);
    expect(detail.data.notes[0]?.body).toBe("Call back after 4pm IST.");
    expect(detail.data.activity.some((item) => item.type === "note_added")).toBe(true);

    const deleted = await apiFetch(`/api/v1/admin/enquiries/${first.id}/notes/${note.id}`, {
      method: "DELETE",
      token: owner.token,
    });
    expect(deleted.status).toBe(200);
    const deletedAgain = await apiFetch(`/api/v1/admin/enquiries/${first.id}/notes/${note.id}`, {
      method: "DELETE",
      token: owner.token,
    });
    expect(deletedAgain.status).toBe(404);
  });

  it("retries notifications truthfully, using configured settings for the admin recipient", async () => {
    const owner = await ownerToken();
    const created = await createEnquiry();

    await apiFetch("/api/v1/admin/settings", {
      method: "PATCH",
      token: owner.token,
      body: { "private.enquiryNotificationEmail": "private-owner@example.test" },
    });

    const unconfigured = await apiFetch(`/api/v1/admin/enquiries/${created.id}/notifications`, {
      method: "POST",
      token: owner.token,
      body: { recipient: "admin" },
    });
    expect(unconfigured.status).toBe(200);
    const unconfiguredBody = await readJson<{ data: { recipient: string; status: string } }>(unconfigured);
    expect(unconfiguredBody.data).toEqual({ recipient: "admin", status: "not_configured" });

    const badRecipient = await apiFetch(`/api/v1/admin/enquiries/${created.id}/notifications`, {
      method: "POST",
      token: owner.token,
      body: { recipient: "everyone" },
    });
    expect(badRecipient.status).toBe(400);

    const env: Env = {
      ...testEnv,
      RESEND_API_KEY: "re_test_key_not_real",
      EMAIL_FROM: "noreply@example.test",
    };
    const sentPayloads: Array<{ to: unknown; subject: unknown }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        sentPayloads.push(JSON.parse(String(init?.body ?? "{}")));
        return new Response(JSON.stringify({ id: "provider-message-1" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }),
    );

    const retryRequest = new Request(
      `https://api.example.test/api/v1/admin/enquiries/${created.id}/notifications`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${owner.token}`,
        },
        body: JSON.stringify({ recipient: "admin" }),
      },
    );
    const retried = await handleRequest(retryRequest, env);
    expect(retried.status).toBe(200);
    const retriedBody = await readJson<{ data: { status: string; providerId: string } }>(retried);
    expect(retriedBody.data).toMatchObject({ status: "sent", providerId: "provider-message-1" });
    expect(sentPayloads).toHaveLength(1);
    expect(sentPayloads[0]?.to).toEqual(["private-owner@example.test"]);

    const clientRetry = await handleRequest(
      new Request(`https://api.example.test/api/v1/admin/enquiries/${created.id}/notifications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${owner.token}`,
        },
        body: JSON.stringify({ recipient: "client" }),
      }),
      env,
    );
    expect(clientRetry.status).toBe(200);
    expect(sentPayloads[1]?.to).toEqual(["asha@example.test"]);

    const detail = await readJson<EnquiryDetailEnvelope>(
      await apiFetch(`/api/v1/admin/enquiries/${created.id}`, { token: owner.token }),
    );
    const sentActivities = detail.data.activity.filter(
      (item) => item.type === "email_admin" && item.detail.retried === true,
    );
    expect(sentActivities.some((item) => item.detail.status === "sent")).toBe(true);
    // The private notification address is never exposed in the enquiry detail.
    expect(JSON.stringify(detail)).not.toContain("private-owner@example.test");
  });
});
