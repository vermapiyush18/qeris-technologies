import { z } from "zod";
import { ANIMATION_KEYS } from "./animations";
import {
  ALLOWED_MEDIA_TYPES,
  BUDGET_VALUES,
  CONTENT_STATUSES,
  ENQUIRY_ACTIVITY_TYPES,
  ENQUIRY_STATUSES,
  MAX_ENQUIRY_BODY_BYTES,
  MAX_PAGE_LIMIT,
  MAX_REFERENCE_LINKS,
  PROJECT_TYPES,
  ROLES,
  USER_STATUSES,
} from "./constants";

export const slugSchema = z
  .string()
  .trim()
  .min(2, "Use at least 2 characters.")
  .max(80, "Use at most 80 characters.")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens.");

export const safeUrlSchema = z
  .string()
  .trim()
  .max(2048, "URL is too long.")
  .refine((value) => {
    if (/[\u0000-\u001f\u007f]/.test(value)) return false;
    try {
      const parsed = new URL(value);
      return (
        (parsed.protocol === "http:" || parsed.protocol === "https:") &&
        parsed.username === "" &&
        parsed.password === ""
      );
    } catch {
      return false;
    }
  }, "Use a full http:// or https:// URL without credentials.");

export const optionalSafeUrlSchema = z.union([z.literal(""), safeUrlSchema]).optional().nullable();

export const contentStatusSchema = z.enum(CONTENT_STATUSES);
export const projectTypeSchema = z.enum(PROJECT_TYPES);
export const enquiryStatusSchema = z.enum(ENQUIRY_STATUSES);
export const enquiryActivityTypeSchema = z.enum(ENQUIRY_ACTIVITY_TYPES);
export const roleSchema = z.enum(ROLES);
export const userStatusSchema = z.enum(USER_STATUSES);
export const animationKeySchema = z.enum(ANIMATION_KEYS);
export const allowedMediaTypeSchema = z.enum(ALLOWED_MEDIA_TYPES);

export type ContentStatus = z.infer<typeof contentStatusSchema>;
export type ProjectType = z.infer<typeof projectTypeSchema>;
export type EnquiryStatus = z.infer<typeof enquiryStatusSchema>;
export type EnquiryActivityType = z.infer<typeof enquiryActivityTypeSchema>;
export type Role = z.infer<typeof roleSchema>;
export type UserStatus = z.infer<typeof userStatusSchema>;
export type AnimationKeyZod = z.infer<typeof animationKeySchema>;

const isoDateOptional = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/, "Use an ISO-8601 UTC timestamp.")
  .nullable()
  .optional();

const stringList = (maxItems: number, maxLength = 160) =>
  z.array(z.string().trim().min(1).max(maxLength)).max(maxItems);

const socialLinkSchema = z.object({
  label: z.string().trim().min(1).max(60),
  url: safeUrlSchema,
});

const textBlockSchema = z.object({
  title: z.string().trim().min(1).max(160),
  body: z.string().trim().min(1).max(2000),
});

const faqItemSchema = z.object({
  question: z.string().trim().min(1).max(240),
  answer: z.string().trim().min(1).max(2000),
});

const galleryItemInputSchema = z.object({
  mediaAssetId: z.string().trim().min(1).max(80),
  caption: z.string().trim().max(240).default(""),
});

/** Split one-per-line or comma-separated link input and validate every link. */
export function parseReferenceLinks(input: string): string[] {
  return input
    .split(/[\n,]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

const referenceLinksSchema = z
  .union([
    z.string().max(2000).transform(parseReferenceLinks),
    z.array(z.string().trim().max(2048)).max(MAX_REFERENCE_LINKS),
  ])
  .pipe(z.array(safeUrlSchema).max(MAX_REFERENCE_LINKS, `Add at most ${MAX_REFERENCE_LINKS} links.`));

export const enquiryCreateSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(120),
  email: z.string().trim().email("Enter a valid email address.").max(254),
  country: z.string().trim().min(2, "Enter your country.").max(100),
  serviceId: z.string().trim().min(1, "Choose a required service.").max(80),
  projectDescription: z
    .string()
    .trim()
    .min(20, "Describe your project in at least 20 characters.")
    .max(5000, "Keep the description under 5000 characters."),
  budgetRange: z.enum(BUDGET_VALUES as [string, ...string[]], {
    errorMap: () => ({ message: "Choose an estimated budget band." }),
  }),
  referenceLinks: referenceLinksSchema.default([]),
  privacyConsent: z.literal(true, {
    errorMap: () => ({ message: "Privacy consent is required." }),
  }),
  submissionKey: z.string().trim().min(8).max(120).optional(),
  website: z.string().max(500).optional().default(""),
  formStartedAt: z.number().int().positive().optional(),
  turnstileToken: z.string().max(4096).optional(),
}).strict();

export const enquiryListQuerySchema = z.object({
  status: enquiryStatusSchema.optional(),
  q: z.string().trim().max(160).optional(),
  archived: z.enum(["0", "1", "all"]).default("0"),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const adminListQuerySchema = z.object({
  status: contentStatusSchema.optional(),
  q: z.string().trim().max(160).optional(),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const auditListQuerySchema = z.object({
  entityType: z.string().trim().max(60).optional(),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const mediaListQuerySchema = z.object({
  q: z.string().trim().max(160).optional(),
  category: z.string().trim().max(60).optional(),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const publicProjectQuerySchema = z.object({
  category: z.string().trim().max(80).optional(),
  type: projectTypeSchema.optional(),
  q: z.string().trim().max(160).optional(),
  featured: z.enum(["0", "1"]).optional(),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const publicArticleQuerySchema = z.object({
  category: z.string().trim().max(80).optional(),
  q: z.string().trim().max(160).optional(),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export type EnquiryCreateInput = z.infer<typeof enquiryCreateSchema>;

export const profileUpdateSchema = z
  .object({
    displayName: z.string().trim().max(80).optional(),
    bio: z.string().trim().max(600).optional(),
    country: z.string().trim().max(80).optional(),
  })
  .strict();

export const settingsPatchSchema = z
  .object({
    "branding.companyName": z.string().trim().min(1).max(120).optional(),
    "branding.tagline": z.string().trim().max(240).optional(),
    "branding.logoMediaId": z.string().trim().max(80).optional(),
    "seo.defaultTitle": z.string().trim().max(160).optional(),
    "seo.defaultDescription": z.string().trim().max(320).optional(),
    "contact.email": z.union([z.literal(""), z.string().trim().email().max(254)]).optional(),
    "contact.phone": z.string().trim().max(40).optional(),
    "contact.socials": z.array(socialLinkSchema).max(10).optional(),
    "payments.india.enabled": z.boolean().optional(),
    "payments.india.upiId": z.string().trim().max(120).optional(),
    "payments.india.phonepeId": z.string().trim().max(120).optional(),
    "payments.india.phonepeInstructions": z.string().trim().max(600).optional(),
    "payments.india.paytmId": z.string().trim().max(120).optional(),
    "payments.india.paytmInstructions": z.string().trim().max(600).optional(),
    "payments.india.qrMediaId": z.string().trim().max(80).optional(),
    "payments.international.enabled": z.boolean().optional(),
    "payments.international.paypalLink": z.union([z.literal(""), safeUrlSchema]).optional(),
    "payments.international.paypalInstructions": z.string().trim().max(600).optional(),
    "private.enquiryNotificationEmail": z
      .union([z.literal(""), z.string().trim().email().max(254)])
      .optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Provide at least one setting to update.");

export const paginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: slugSchema.optional(),
  sortOrder: z.coerce.number().int().min(0).max(10000).optional(),
});

const projectBaseFields = {
  title: z.string().trim().min(2).max(160),
  slug: slugSchema,
  categoryId: z.string().trim().max(80).nullable().optional(),
  projectType: projectTypeSchema,
  shortDescription: z.string().trim().min(10).max(240),
  overview: z.string().trim().max(5000),
  problem: z.string().trim().max(5000),
  solution: z.string().trim().max(5000),
  approach: z.string().trim().max(5000),
  challenges: z.string().trim().max(5000),
  features: stringList(30, 300),
  technologies: stringList(40, 80),
  outcomes: stringList(30, 300),
  coverMediaId: z.string().trim().max(80).nullable().optional(),
  gallery: z.array(galleryItemInputSchema).max(30),
  videoUrl: optionalSafeUrlSchema,
  liveUrl: optionalSafeUrlSchema,
  repoUrl: optionalSafeUrlSchema,
  seoTitle: z.string().trim().max(160),
  seoDescription: z.string().trim().max(320),
  status: contentStatusSchema,
  featured: z.boolean(),
  sortOrder: z.coerce.number().int().min(0).max(100000),
  publishedAt: isoDateOptional,
  serviceIds: stringList(20, 80),
};

export const projectInputSchema = z.object({
  ...projectBaseFields,
  overview: projectBaseFields.overview.default(""),
  problem: projectBaseFields.problem.default(""),
  solution: projectBaseFields.solution.default(""),
  approach: projectBaseFields.approach.default(""),
  challenges: projectBaseFields.challenges.default(""),
  features: projectBaseFields.features.default([]),
  technologies: projectBaseFields.technologies.default([]),
  outcomes: projectBaseFields.outcomes.default([]),
  gallery: projectBaseFields.gallery.default([]),
  seoTitle: projectBaseFields.seoTitle.default(""),
  seoDescription: projectBaseFields.seoDescription.default(""),
  status: projectBaseFields.status.default("draft"),
  featured: projectBaseFields.featured.default(false),
  sortOrder: projectBaseFields.sortOrder.default(0),
  serviceIds: projectBaseFields.serviceIds.default([]),
});

export const projectUpdateSchema = z.object(projectBaseFields).partial();
export type ProjectInput = z.infer<typeof projectInputSchema>;
export type ProjectUpdateInput = z.infer<typeof projectUpdateSchema>;

const serviceBaseFields = {
  name: z.string().trim().min(2).max(120),
  slug: slugSchema,
  tagline: z.string().trim().max(200),
  summary: z.string().trim().min(10).max(320),
  intro: z.string().trim().min(10).max(3000),
  problems: z.array(textBlockSchema).max(12),
  solutions: z.array(textBlockSchema).max(12),
  capabilities: z.array(textBlockSchema).max(20),
  technologies: stringList(40, 80),
  approach: z.array(textBlockSchema).max(12),
  faqs: z.array(faqItemSchema).max(20),
  animationKey: animationKeySchema,
  heroImageMediaId: z.string().trim().max(80).nullable().optional(),
  seoTitle: z.string().trim().max(160),
  seoDescription: z.string().trim().max(320),
  status: contentStatusSchema,
  sortOrder: z.coerce.number().int().min(0).max(100000),
  publishedAt: isoDateOptional,
};

export const serviceInputSchema = z.object({
  ...serviceBaseFields,
  tagline: serviceBaseFields.tagline.default(""),
  problems: serviceBaseFields.problems.default([]),
  solutions: serviceBaseFields.solutions.default([]),
  capabilities: serviceBaseFields.capabilities.default([]),
  technologies: serviceBaseFields.technologies.default([]),
  approach: serviceBaseFields.approach.default([]),
  faqs: serviceBaseFields.faqs.default([]),
  seoTitle: serviceBaseFields.seoTitle.default(""),
  seoDescription: serviceBaseFields.seoDescription.default(""),
  status: serviceBaseFields.status.default("draft"),
  sortOrder: serviceBaseFields.sortOrder.default(0),
});

export const serviceUpdateSchema = z.object(serviceBaseFields).partial();
export const serviceReorderSchema = z.object({
  ids: z.array(z.string().trim().min(1).max(80)).min(1).max(100),
});
export type ServiceInput = z.infer<typeof serviceInputSchema>;
export type ServiceUpdateInput = z.infer<typeof serviceUpdateSchema>;

const articleBaseFields = {
  title: z.string().trim().min(3).max(200),
  slug: slugSchema,
  authorName: z.string().trim().min(2).max(120),
  authorUserId: z.string().trim().max(80).nullable().optional(),
  categoryId: z.string().trim().max(80).nullable().optional(),
  coverMediaId: z.string().trim().max(80).nullable().optional(),
  summary: z.string().trim().min(10).max(400),
  bodyMarkdown: z.string().trim().min(20).max(100000),
  seoTitle: z.string().trim().max(160),
  seoDescription: z.string().trim().max(320),
  status: contentStatusSchema,
  publishedAt: isoDateOptional,
};

export const articleInputSchema = z.object({
  ...articleBaseFields,
  seoTitle: articleBaseFields.seoTitle.default(""),
  seoDescription: articleBaseFields.seoDescription.default(""),
  status: articleBaseFields.status.default("draft"),
});

export const articleUpdateSchema = z.object(articleBaseFields).partial();
export type ArticleInput = z.infer<typeof articleInputSchema>;
export type ArticleUpdateInput = z.infer<typeof articleUpdateSchema>;

const teamBaseFields = {
  name: z.string().trim().min(2).max(120),
  role: z.string().trim().min(2).max(120),
  bio: z.string().trim().max(3000),
  skills: stringList(30, 80),
  imageMediaId: z.string().trim().max(80).nullable().optional(),
  socials: z.array(socialLinkSchema).max(10),
  status: contentStatusSchema,
  sortOrder: z.coerce.number().int().min(0).max(100000),
};

export const teamInputSchema = z.object({
  ...teamBaseFields,
  bio: teamBaseFields.bio.default(""),
  skills: teamBaseFields.skills.default([]),
  socials: teamBaseFields.socials.default([]),
  status: teamBaseFields.status.default("draft"),
  sortOrder: teamBaseFields.sortOrder.default(0),
});

export const teamUpdateSchema = z.object(teamBaseFields).partial();
export type TeamInput = z.infer<typeof teamInputSchema>;
export type TeamUpdateInput = z.infer<typeof teamUpdateSchema>;

const testimonialBaseFields = {
  quote: z.string().trim().min(10).max(2000),
  authorName: z.string().trim().min(2).max(120),
  authorRole: z.string().trim().max(120),
  company: z.string().trim().max(120),
  avatarMediaId: z.string().trim().max(80).nullable().optional(),
  projectId: z.string().trim().max(80).nullable().optional(),
  sourceUrl: optionalSafeUrlSchema,
  consentConfirmed: z.boolean(),
  status: contentStatusSchema,
  sortOrder: z.coerce.number().int().min(0).max(100000),
};

function checkTestimonialConsent(
  value: { status?: string; consentConfirmed?: boolean },
  ctx: z.RefinementCtx,
): void {
  if (value.status === "published" && value.consentConfirmed !== true) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["consentConfirmed"],
      message: "Record consent before publishing a testimonial.",
    });
  }
}

export const testimonialInputSchema = z
  .object({
    ...testimonialBaseFields,
    authorRole: testimonialBaseFields.authorRole.default(""),
    company: testimonialBaseFields.company.default(""),
    consentConfirmed: testimonialBaseFields.consentConfirmed.default(false),
    status: testimonialBaseFields.status.default("draft"),
    sortOrder: testimonialBaseFields.sortOrder.default(0),
  })
  .superRefine(checkTestimonialConsent);

// Consent for a PATCH is resolved against the existing row by the Worker; only
// create payloads require consentConfirmed to be present in the request body.
export const testimonialUpdateSchema = z.object(testimonialBaseFields).partial();
export type TestimonialInput = z.infer<typeof testimonialInputSchema>;
export type TestimonialUpdateInput = z.infer<typeof testimonialUpdateSchema>;

export const statusOnlySchema = z.object({ status: contentStatusSchema });
export const enquiryPatchSchema = z
  .object({
    status: enquiryStatusSchema.optional(),
    archived: z.boolean().optional(),
  })
  .strict()
  .refine((value) => value.status !== undefined || value.archived !== undefined, "Provide a status or archived flag.");

export const noteInputSchema = z.object({
  body: z.string().trim().min(1, "Enter a note.").max(4000),
});
export const notificationRetrySchema = z.object({ recipient: z.enum(["admin", "client"]) });

export const mediaMetadataSchema = z
  .object({
    title: z.string().trim().max(160).optional(),
    altText: z.string().trim().max(320).optional(),
    category: z.string().trim().min(1).max(60).optional(),
    tags: z.union([z.array(z.string().trim().max(60)).max(20), z.string().max(600)]).optional(),
  })
  .strict();

export function parseMediaTags(input: unknown): string[] | undefined {
  if (input === undefined) return undefined;
  if (Array.isArray(input)) return input.map((item) => String(item).trim()).filter(Boolean).slice(0, 20);
  const raw = String(input).trim();
  if (!raw) return [];
  if (raw.startsWith("[")) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((item) => String(item).trim()).filter(Boolean).slice(0, 20);
    } catch {
      // Treat as comma-separated below.
    }
  }
  return raw.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 20);
}

export const MAX_ENQUIRY_JSON_BYTES = MAX_ENQUIRY_BODY_BYTES;
