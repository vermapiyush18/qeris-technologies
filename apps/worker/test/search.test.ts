import { beforeEach, describe, expect, it } from "vitest";
import { apiFetch, ownerToken, readJson, resetData } from "./helpers.js";

interface ListEnvelope {
  data: unknown[];
  meta: { total: number; limit: number; offset: number };
}

describe("search queries", () => {
  beforeEach(async () => {
    await resetData();
  });

  it("handles long search terms and literal wildcard characters on public and admin lists", async () => {
    const owner = await ownerToken();
    const longQuery = "a".repeat(80);
    const wildcardQuery = encodeURIComponent("%_\\");

    for (const path of ["/api/v1/projects", "/api/v1/articles"]) {
      for (const q of [longQuery, wildcardQuery]) {
        const res = await apiFetch(`${path}?q=${q}`);
        expect(res.status, `${path}?q=${q}`).toBe(200);
        const body = await readJson<ListEnvelope>(res);
        expect(body.meta.total).toBe(0);
      }
    }

    for (const path of [
      "/api/v1/admin/projects",
      "/api/v1/admin/articles",
      "/api/v1/admin/enquiries",
      "/api/v1/admin/media",
      "/api/v1/admin/services",
      "/api/v1/admin/team",
      "/api/v1/admin/testimonials",
    ]) {
      for (const q of [longQuery, wildcardQuery]) {
        const res = await apiFetch(`${path}?q=${q}`, { token: owner.token });
        expect(res.status, `${path}?q=${q}`).toBe(200);
        const body = await readJson<ListEnvelope>(res);
        expect(body.meta.total).toBe(0);
      }
    }
  });
});
