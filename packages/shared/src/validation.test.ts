import { describe, expect, it } from "vitest";
import {
  BUDGET_VALUES,
  MAX_REFERENCE_LINKS,
  enquiryCreateSchema,
  enquiryPatchSchema,
  parseMediaTags,
  parseReferenceLinks,
  profileUpdateSchema,
  projectInputSchema,
  projectUpdateSchema,
  safeUrlSchema,
  serviceInputSchema,
  serviceUpdateSchema,
  settingsPatchSchema,
  slugSchema,
  testimonialInputSchema,
  testimonialUpdateSchema,
} from "./index";

const validEnquiry = {
  fullName: "Asha Rao",
  email: "asha@example.com",
  country: "India",
  serviceId: "svc-web-development",
  projectDescription: "We need a new marketing site with a project enquiry workflow.",
  budgetRange: BUDGET_VALUES[1],
  referenceLinks: "",
  privacyConsent: true,
};

describe("enquiry schema", () => {
  it("accepts the eight required fields with optional links as a string", () => {
    const parsed = enquiryCreateSchema.safeParse({
      ...validEnquiry,
      referenceLinks: "https://example.com/brief\nhttps://example.com/spec",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.referenceLinks).toEqual([
        "https://example.com/brief",
        "https://example.com/spec",
      ]);
      expect(parsed.data.website).toBe("");
    }
  });

  it("rejects missing consent, short descriptions and unsafe links", () => {
    const noConsent = enquiryCreateSchema.safeParse({ ...validEnquiry, privacyConsent: false });
    expect(noConsent.success).toBe(false);
    const shortDescription = enquiryCreateSchema.safeParse({
      ...validEnquiry,
      projectDescription: "Too short",
    });
    expect(shortDescription.success).toBe(false);
    const badLink = enquiryCreateSchema.safeParse({
      ...validEnquiry,
      referenceLinks: "javascript:alert(1)",
    });
    expect(badLink.success).toBe(false);
    const tooMany = enquiryCreateSchema.safeParse({
      ...validEnquiry,
      referenceLinks: Array.from(
        { length: MAX_REFERENCE_LINKS + 1 },
        (_, i) => `https://example.com/${i}`,
      ),
    });
    expect(tooMany.success).toBe(false);
  });

  it("rejects unknown fields to keep the contract exact", () => {
    const parsed = enquiryCreateSchema.safeParse({ ...validEnquiry, role: "owner" });
    expect(parsed.success).toBe(false);
  });
});

describe("url and slug validation", () => {
  it("accepts http/https URLs and rejects credentials or other schemes", () => {
    expect(safeUrlSchema.safeParse("https://example.com/path?q=1").success).toBe(true);
    expect(safeUrlSchema.safeParse("http://example.com").success).toBe(true);
    expect(safeUrlSchema.safeParse("javascript:alert(1)").success).toBe(false);
    expect(safeUrlSchema.safeParse("https://user:pass@example.com").success).toBe(false);
    expect(safeUrlSchema.safeParse("ftp://example.com").success).toBe(false);
    expect(safeUrlSchema.safeParse("https://example.com/a\u0000b").success).toBe(false);
  });

  it("requires lowercase kebab-case slugs", () => {
    expect(slugSchema.safeParse("web-development").success).toBe(true);
    expect(slugSchema.safeParse("Web Development").success).toBe(false);
    expect(slugSchema.safeParse("a").success).toBe(false);
    expect(slugSchema.safeParse("double--hyphen").success).toBe(false);
  });

  it("splits reference links on newlines and commas", () => {
    expect(parseReferenceLinks(" https://a.example \n\n https://b.example, https://c.example ")).toEqual([
      "https://a.example",
      "https://b.example",
      "https://c.example",
    ]);
  });
});

describe("admin schemas", () => {
  it("builds update schemas without injecting create defaults", () => {
    expect(projectUpdateSchema.parse({ title: "Renamed project" })).toEqual({
      title: "Renamed project",
    });
    expect(serviceUpdateSchema.parse({ name: "Renamed service" })).toEqual({
      name: "Renamed service",
    });
    expect(testimonialUpdateSchema.parse({ quote: "Updated quote text for the project." })).toEqual({
      quote: "Updated quote text for the project.",
    });
  });

  it("applies create defaults for project and service inputs", () => {
    const project = projectInputSchema.parse({
      title: "Example project",
      slug: "example-project",
      projectType: "personal",
      shortDescription: "A concise description of the project.",
    });
    expect(project.status).toBe("draft");
    expect(project.featured).toBe(false);
    expect(project.features).toEqual([]);
    expect(project.serviceIds).toEqual([]);

    const service = serviceInputSchema.parse({
      name: "Example service",
      slug: "example-service",
      summary: "A concise service summary for testing.",
      intro: "A longer introduction for the service input schema.",
      animationKey: "digital-structure",
    });
    expect(service.status).toBe("draft");
    expect(service.faqs).toEqual([]);
  });

  it("requires recorded consent before publishing a testimonial", () => {
    const base = {
      quote: "The team explained each step before changing anything.",
      authorName: "Asha Rao",
      status: "published",
      consentConfirmed: false,
    };
    expect(testimonialInputSchema.safeParse(base).success).toBe(false);
    expect(testimonialInputSchema.safeParse({ ...base, consentConfirmed: true }).success).toBe(true);
    // Partial PATCHes resolve consent against the stored row in the Worker; the
    // schema therefore accepts a status-only patch while create requires consent.
    expect(testimonialUpdateSchema.safeParse({ status: "published" }).success).toBe(true);
  });

  it("validates settings patch keys and emails", () => {
    expect(settingsPatchSchema.safeParse({ "branding.companyName": "Acme" }).success).toBe(true);
    expect(settingsPatchSchema.safeParse({ "branding.companyName": "Acme", unknown: 1 }).success).toBe(false);
    expect(settingsPatchSchema.safeParse({ "contact.email": "not-an-email" }).success).toBe(false);
    expect(settingsPatchSchema.safeParse({ "contact.email": "" }).success).toBe(true);
    expect(settingsPatchSchema.safeParse({}).success).toBe(false);
  });

  it("validates profile updates without allowing extra fields", () => {
    expect(profileUpdateSchema.safeParse({ displayName: "Asha", bio: "Engineer", country: "India" }).success).toBe(
      true,
    );
    expect(profileUpdateSchema.safeParse({ role: "owner" }).success).toBe(false);
  });

  it("validates enquiry status/archive patches", () => {
    expect(enquiryPatchSchema.safeParse({ status: "in_review" }).success).toBe(true);
    expect(enquiryPatchSchema.safeParse({ archived: true }).success).toBe(true);
    expect(enquiryPatchSchema.safeParse({}).success).toBe(false);
    expect(enquiryPatchSchema.safeParse({ status: "unknown" }).success).toBe(false);
  });

  it("parses media tags from arrays, JSON strings or comma lists", () => {
    expect(parseMediaTags(["hero", " web "])).toEqual(["hero", "web"]);
    expect(parseMediaTags('["hero","web"]')).toEqual(["hero", "web"]);
    expect(parseMediaTags("hero, web, , ui")).toEqual(["hero", "web", "ui"]);
    expect(parseMediaTags(undefined)).toBeUndefined();
  });
});
