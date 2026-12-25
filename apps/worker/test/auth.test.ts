import { SignJWT, importJWK, type JWK } from "jose";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleRequest } from "../src/index.js";
import type { Env } from "../src/env.js";
import { TEST_PRIVATE_JWK } from "./fixtures/test-jwks.js";
import {
  apiFetch,
  ownerToken,
  provisionOwner,
  readJson,
  resetData,
  signTestToken,
  testEnv,
} from "./helpers.js";

interface ErrorEnvelope {
  error: { code: string; message: string; details?: Record<string, unknown>; requestId: string };
}

interface MeEnvelope {
  data: {
    id: string;
    email: string;
    displayName: string;
    role: "user" | "owner";
    profile: { displayName: string; bio: string; country: string };
  };
}

async function rawToken(claims: Record<string, unknown>, options: { alg?: string } = {}): Promise<string> {
  if (options.alg === "HS256") {
    return new SignJWT(claims)
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .sign(new TextEncoder().encode("not-the-rsa-key"));
  }
  const key = (await importJWK(TEST_PRIVATE_JWK as JWK, "RS256")) as CryptoKey;
  return new SignJWT(claims)
    .setProtectedHeader({ alg: "RS256", kid: "test-key-1", typ: "JWT" })
    .sign(key);
}

describe("Firebase token verification and authorization", () => {
  beforeEach(async () => {
    await resetData();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("rejects missing, malformed and non-Bearer authorization headers", async () => {
    const missing = await apiFetch("/api/v1/me");
    expect(missing.status).toBe(401);
    expect((await readJson<ErrorEnvelope>(missing)).error.code).toBe("UNAUTHENTICATED");

    for (const header of ["Bearer", "Basic abc", "Bearer not.a.jwt", "Token abc"]) {
      const response = await apiFetch("/api/v1/me", { headers: { Authorization: header } });
      expect(response.status, header).toBe(401);
      expect((await readJson<ErrorEnvelope>(response)).error.code).toBe("UNAUTHENTICATED");
    }
  });

  it("rejects tokens signed with a wrong key, wrong algorithm or tampered payload", async () => {
    const valid = await signTestToken();
    const [header, payload, signature] = valid.split(".");
    const tamperedPayload = Buffer.from(
      JSON.stringify({ ...JSON.parse(Buffer.from(payload!, "base64url").toString()), sub: "owner-uid-1" }),
    ).toString("base64url");

    const cases: Array<[string, string]> = [
      ["tampered", `${header}.${tamperedPayload}.${signature}`],
      ["truncated", `${header}.${payload}`],
      ["wrong-alg", await rawToken({ sub: "uid", auth_time: 1 }, { alg: "HS256" })],
    ];
    for (const [label, token] of cases) {
      const response = await apiFetch("/api/v1/me", { token });
      expect(response.status, label).toBe(401);
      expect((await readJson<ErrorEnvelope>(response)).error.code, label).toBe("UNAUTHENTICATED");
    }
  });

  it("rejects expired, wrong-audience, wrong-issuer and future-issued tokens", async () => {
    const cases = [
      await signTestToken({ expiresIn: -120 }),
      await signTestToken({ audience: "other-project" }),
      await signTestToken({ issuer: "https://securetoken.google.com/other-project" }),
      await signTestToken({ issuedAt: Math.floor(Date.now() / 1000) + 600, expiresIn: 7200 }),
    ];
    for (const token of cases) {
      const response = await apiFetch("/api/v1/me", { token });
      expect(response.status).toBe(401);
      expect((await readJson<ErrorEnvelope>(response)).error.code).toBe("UNAUTHENTICATED");
    }
  });

  it("rejects a validly signed token that is missing required Firebase claims", async () => {
    const now = Math.floor(Date.now() / 1000);
    const tokens = [
      // Missing subject.
      await rawToken({
        aud: "demo-test-project",
        iss: "https://securetoken.google.com/demo-test-project",
        iat: now,
        exp: now + 3600,
        auth_time: now,
      }),
      // Missing auth_time.
      await rawToken({
        sub: "uid-no-auth-time",
        aud: "demo-test-project",
        iss: "https://securetoken.google.com/demo-test-project",
        iat: now,
        exp: now + 3600,
      }),
      // Future auth_time.
      await rawToken({
        sub: "uid-future-auth",
        aud: "demo-test-project",
        iss: "https://securetoken.google.com/demo-test-project",
        iat: now,
        exp: now + 3600,
        auth_time: now + 3600,
      }),
    ];
    for (const token of tokens) {
      const response = await apiFetch("/api/v1/me", { token });
      expect(response.status).toBe(401);
      expect((await readJson<ErrorEnvelope>(response)).error.code).toBe("UNAUTHENTICATED");
    }
  });

  it("returns 503 AUTH_NOT_CONFIGURED when the Firebase project id is missing or test keys are malformed", async () => {
    const token = await signTestToken();
    const noProject: Env = { ...testEnv, FIREBASE_PROJECT_ID: "" };
    const response = await handleRequest(
      new Request("https://api.example.test/api/v1/me", {
        headers: { Authorization: `Bearer ${token}` },
      }),
      noProject,
    );
    expect(response.status).toBe(503);
    expect((await readJson<ErrorEnvelope>(response)).error.code).toBe("AUTH_NOT_CONFIGURED");

    const badKeys: Env = { ...testEnv, FIREBASE_JWKS_JSON: "{not-json" };
    const malformed = await handleRequest(
      new Request("https://api.example.test/api/v1/me", {
        headers: { Authorization: `Bearer ${token}` },
      }),
      badKeys,
    );
    expect(malformed.status).toBe(503);
    expect((await readJson<ErrorEnvelope>(malformed)).error.code).toBe("AUTH_NOT_CONFIGURED");

    const emptyKeys: Env = { ...testEnv, FIREBASE_JWKS_JSON: JSON.stringify({ keys: [] }) };
    const missing = await handleRequest(
      new Request("https://api.example.test/api/v1/me", {
        headers: { Authorization: `Bearer ${token}` },
      }),
      emptyKeys,
    );
    expect(missing.status).toBe(503);
  });

  it("creates a normal user on first sign-in, never an owner, and returns their profile", async () => {
    const token = await signTestToken({ uid: "new-user-uid", email: "new@example.test" });
    const response = await apiFetch("/api/v1/me", { token });
    expect(response.status).toBe(200);
    const body = await readJson<MeEnvelope>(response);
    expect(body.data.role).toBe("user");
    expect(body.data.email).toBe("new@example.test");
    expect(body.data.displayName).toBe("new@example.test");
    expect(body.data.profile).toEqual({ displayName: "", bio: "", country: "" });

    const row = await testEnv.DB.prepare("SELECT * FROM users WHERE firebase_uid = ?")
      .bind("new-user-uid")
      .first<{ role: string; status: string }>();
    expect(row).toMatchObject({ role: "user", status: "active" });

    // Signing in again reuses the same row and updates the email snapshot.
    const again = await apiFetch("/api/v1/me", {
      token: await signTestToken({ uid: "new-user-uid", email: "changed@example.test" }),
    });
    expect(again.status).toBe(200);
    const againBody = await readJson<MeEnvelope>(again);
    expect(againBody.data.id).toBe(body.data.id);
    expect(againBody.data.email).toBe("changed@example.test");
    const count = await testEnv.DB.prepare("SELECT COUNT(*) AS total FROM users").first<{ total: number }>();
    expect(count?.total).toBe(1);
  });

  it("lets normal users read and update only their own profile with strict validation", async () => {
    const token = await signTestToken({ uid: "profile-uid", email: "profile@example.test" });
    const updated = await apiFetch("/api/v1/me/profile", {
      method: "PATCH",
      token,
      body: { displayName: "Asha Rao", bio: "Product lead", country: "India" },
    });
    expect(updated.status).toBe(200);
    expect((await readJson<{ data: Record<string, string> }>(updated)).data).toEqual({
      displayName: "Asha Rao",
      bio: "Product lead",
      country: "India",
    });

    const me = await apiFetch("/api/v1/me", { token });
    expect((await readJson<MeEnvelope>(me)).data.displayName).toBe("Asha Rao");

    const rejected: Array<Record<string, unknown>> = [
      { role: "owner" },
      { displayName: "x".repeat(81) },
      { bio: 123 },
    ];
    for (const body of rejected) {
      const response = await apiFetch("/api/v1/me/profile", { method: "PATCH", token, body });
      expect(response.status).toBe(400);
      expect((await readJson<ErrorEnvelope>(response)).error.code).toBe("VALIDATION_ERROR");
    }
  });

  it("blocks disabled accounts even with a valid token", async () => {
    const user = await provisionOwner({ uid: "disabled-uid", email: "disabled@example.test" });
    await testEnv.DB.prepare("UPDATE users SET status = 'disabled' WHERE id = ?").bind(user.id).run();
    const token = await signTestToken({ uid: user.uid, email: user.email });

    const me = await apiFetch("/api/v1/me", { token });
    expect(me.status).toBe(403);
    expect((await readJson<ErrorEnvelope>(me)).error.code).toBe("ACCOUNT_DISABLED");

    const admin = await apiFetch("/api/v1/admin/overview", { token });
    expect(admin.status).toBe(403);
    expect((await readJson<ErrorEnvelope>(admin)).error.code).toBe("ACCOUNT_DISABLED");
  });

  it("returns 401 without a token and 403 for non-owner or unknown-owner admin requests", async () => {
    const anonymous = await apiFetch("/api/v1/admin/overview");
    expect(anonymous.status).toBe(401);
    expect((await readJson<ErrorEnvelope>(anonymous)).error.code).toBe("UNAUTHENTICATED");

    const normal = await signTestToken({ uid: "normal-uid", email: "normal@example.test" });
    const forbidden = await apiFetch("/api/v1/admin/overview", { token: normal });
    expect(forbidden.status).toBe(403);
    expect((await readJson<ErrorEnvelope>(forbidden)).error.code).toBe("FORBIDDEN");

    // A valid token for an account that was never provisioned in the users table.
    const owner = await ownerToken();
    // Remove the owner to simulate a stale or deleted owner mapping.
    await testEnv.DB.prepare("DELETE FROM users WHERE id = ?").bind(owner.id).run();
    const gone = await apiFetch("/api/v1/admin/overview", { token: owner.token });
    expect(gone.status).toBe(403);
    expect((await readJson<ErrorEnvelope>(gone)).error.code).toBe("FORBIDDEN");
  });

  it("allows the provisioned owner and enforces a single owner at the database level", async () => {
    const owner = await ownerToken();
    const allowed = await apiFetch("/api/v1/admin/overview", { token: owner.token });
    expect(allowed.status).toBe(200);

    const now = new Date().toISOString();
    await expect(
      testEnv.DB.prepare(
        `INSERT INTO users (id, firebase_uid, email, role, status, created_at, updated_at)
         VALUES ('owner-user-2', 'owner-uid-2', 'owner2@example.test', 'owner', 'active', ?, ?)`,
      )
        .bind(now, now)
        .run(),
    ).rejects.toThrow();

    // Normal users remain allowed as multiple rows.
    await testEnv.DB.prepare(
      `INSERT INTO users (id, firebase_uid, email, role, status, created_at, updated_at)
       VALUES ('normal-user-2', 'normal-uid-2', 'normal2@example.test', 'user', 'active', ?, ?)`,
    )
      .bind(now, now)
      .run();
  });

  it("never leaks private admin data through public or /me routes", async () => {
    const owner = await ownerToken();
    const admin = await apiFetch("/api/v1/admin/overview", { token: owner.token });
    expect(admin.status).toBe(200);

    const publicSettings = await apiFetch("/api/v1/settings/public");
    const text = await publicSettings.text();
    expect(text).not.toContain("private.enquiryNotificationEmail");
    expect(text).not.toContain("owner-user-1");

    const me = await apiFetch("/api/v1/me", { token: owner.token });
    const meText = await me.text();
    expect(meText).not.toContain("enquiries");
    expect(meText).not.toContain("audit");
  });
});
