import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

describe("worker smoke", () => {
  it("responds to health check", async () => {
    const response = await SELF.fetch("https://api.example.test/api/v1/health");
    expect(response.status).toBe(200);
    const body = (await response.json()) as { data: { status: string; environment: string } };
    expect(body.data.status).toBe("ok");
    expect(body.data.environment).toBe("test");
  });

  it("serves the ten seeded services", async () => {
    const response = await SELF.fetch("https://api.example.test/api/v1/services");
    expect(response.status).toBe(200);
    const body = (await response.json()) as { data: Array<{ slug: string }> };
    expect(body.data).toHaveLength(10);
  });
});
