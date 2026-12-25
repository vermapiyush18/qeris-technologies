import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ALL_SETTINGS_KEYS,
  ANIMATION_KEYS,
  ANIMATION_SPECS,
  BUDGET_BANDS,
  BUDGET_VALUES,
  DEFAULT_SETTINGS,
  ENQUIRY_RATE_LIMITS,
  MAX_ENQUIRY_BODY_BYTES,
  MAX_MULTIPART_BYTES,
  MAX_REFERENCE_LINKS,
  MAX_UPLOAD_BYTES,
  SITE_NAV,
  isAnimationKey,
} from "./index";

const services = JSON.parse(
  readFileSync(resolve(process.cwd(), "packages/shared/data/services.json"), "utf8"),
) as Array<Record<string, unknown>>;

describe("shared constants", () => {
  it("keeps the public navigation focused on the agreed six routes", () => {
    expect(SITE_NAV.map((item) => item.href)).toEqual([
      "/",
      "/services",
      "/work",
      "/about",
      "/insights",
      "/contact",
    ]);
  });

  it("defines paired INR/USD budget bands and matching values", () => {
    expect(BUDGET_BANDS).toHaveLength(6);
    expect(BUDGET_VALUES).toEqual(BUDGET_BANDS.map((band) => band.value));
    for (const band of BUDGET_BANDS) {
      expect(band.value).toContain("₹");
      expect(band.value).toContain("$");
    }
  });

  it("keeps upload and enquiry limits bounded", () => {
    expect(MAX_UPLOAD_BYTES).toBe(5 * 1024 * 1024);
    expect(MAX_MULTIPART_BYTES).toBeGreaterThan(MAX_UPLOAD_BYTES);
    expect(MAX_ENQUIRY_BODY_BYTES).toBe(64 * 1024);
    expect(MAX_REFERENCE_LINKS).toBe(5);
    expect(Object.keys(ENQUIRY_RATE_LIMITS)).toEqual(["enquiry:15m", "enquiry:24h"]);
  });

  it("has defaults for every allowlisted setting key and no secret keys", () => {
    for (const key of ALL_SETTINGS_KEYS) {
      expect(DEFAULT_SETTINGS).toHaveProperty(key);
    }
    expect(
      Object.keys(DEFAULT_SETTINGS).every((key) => (ALL_SETTINGS_KEYS as readonly string[]).includes(key)),
    ).toBe(true);
    expect(ALL_SETTINGS_KEYS.some((key) => /api[_-]?key|secret|password|token/i.test(key))).toBe(false);
    expect(DEFAULT_SETTINGS["branding.companyName"]).toBe("[COMPANY_NAME]");
  });
});

describe("animation contracts", () => {
  it("defines metadata for every animation key with text alternatives", () => {
    expect(ANIMATION_KEYS).toHaveLength(10);
    for (const key of ANIMATION_KEYS) {
      const spec = ANIMATION_SPECS[key];
      expect(spec.key).toBe(key);
      expect(spec.durationSeconds).toBeGreaterThanOrEqual(10);
      expect(spec.durationSeconds).toBeLessThanOrEqual(16);
      expect(spec.fallbackDescription.length).toBeGreaterThan(30);
      expect(spec.posterAlt.length).toBeGreaterThan(20);
      expect(spec.objective.length).toBeGreaterThan(20);
      expect(spec.interactionHint.length).toBeGreaterThan(10);
    }
    expect(ANIMATION_KEYS.filter((key) => ANIMATION_SPECS[key].renderer === "three")).toEqual([
      ...ANIMATION_KEYS,
    ]);
  });

  it("recognises only known keys", () => {
    expect(isAnimationKey("neural-network")).toBe(true);
    expect(isAnimationKey("not-a-scene")).toBe(false);
  });
});

describe("canonical services data", () => {
  it("contains ten published services with unique slugs and animation keys", () => {
    expect(services).toHaveLength(10);
    const slugs = new Set(services.map((service) => service.slug));
    const keys = new Set(services.map((service) => service.animationKey));
    expect(slugs.size).toBe(10);
    expect(keys.size).toBe(10);
    expect([...keys].sort()).toEqual([...ANIMATION_KEYS].sort());
    for (const service of services) {
      expect(service.status).toBe("published");
      expect(typeof service.name).toBe("string");
      expect((service.summary as string).length).toBeGreaterThan(30);
      expect(Array.isArray(service.problems)).toBe(true);
      expect((service.faqs as unknown[]).length).toBeGreaterThan(0);
    }
  });

  it("keeps FAQ entries in the shared question/answer shape", () => {
    for (const service of services) {
      for (const faq of service.faqs as Array<Record<string, unknown>>) {
        expect(typeof faq.question).toBe("string");
        expect(typeof faq.answer).toBe("string");
        expect(faq).not.toHaveProperty("q");
      }
    }
  });
});
