/**
 * Shared constants used by both the Next.js frontend and the Cloudflare Worker.
 * No secrets, credentials or private identifiers belong in this file.
 */

export const DEFAULT_COMPANY_NAME = "[COMPANY_NAME]";

export const SITE_NAV = [
  { label: "Home", href: "/" },
  { label: "Capabilities", href: "/services" },
  { label: "Work", href: "/work" },
  { label: "About", href: "/about" },
  { label: "Insights", href: "/insights" },
  { label: "Contact", href: "/contact" },
] as const;

/** Indicative budget bands shown verbatim in the enquiry form and stored as snapshots. */
export const BUDGET_BANDS = [
  { value: "Under ₹50,000 / Under $600", label: "Under ₹50,000 / under $600" },
  { value: "₹50,000 – ₹1,50,000 / $600 – $1,800", label: "₹50,000 – ₹1,50,000 / $600 – $1,800" },
  { value: "₹1,50,000 – ₹5,00,000 / $1,800 – $6,000", label: "₹1,50,000 – ₹5,00,000 / $1,800 – $6,000" },
  { value: "₹5,00,000 – ₹15,00,000 / $6,000 – $18,000", label: "₹5,00,000 – ₹15,00,000 / $6,000 – $18,000" },
  { value: "₹15,00,000 – ₹40,00,000 / $18,000 – $48,000", label: "₹15,00,000 – ₹40,00,000 / $18,000 – $48,000" },
  { value: "Above ₹40,00,000 / Above $48,000", label: "Above ₹40,00,000 / above $48,000" },
] as const;

export type BudgetBand = (typeof BUDGET_BANDS)[number]["value"];
export const BUDGET_VALUES: readonly string[] = BUDGET_BANDS.map((band) => band.value);

export const ALLOWED_MEDIA_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
] as const;

export type AllowedMediaType = (typeof ALLOWED_MEDIA_TYPES)[number];

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_MULTIPART_BYTES = 6 * 1024 * 1024;
export const MAX_ENQUIRY_BODY_BYTES = 64 * 1024;
export const MAX_MIN_FILL_MS = 2500;
export const MAX_REFERENCE_LINKS = 5;

export const ENQUIRY_RATE_LIMITS = {
  "enquiry:15m": { windowSeconds: 15 * 60, limit: 5 },
  "enquiry:24h": { windowSeconds: 24 * 60 * 60, limit: 20 },
} as const;

export const ROLES = ["user", "owner"] as const;
export const USER_STATUSES = ["active", "disabled"] as const;
export const CONTENT_STATUSES = ["draft", "published", "archived"] as const;
export const PROJECT_TYPES = ["client", "personal", "internal_demo"] as const;
export const ENQUIRY_STATUSES = [
  "new",
  "in_review",
  "contacted",
  "in_progress",
  "completed",
  "rejected",
] as const;
export const ENQUIRY_ACTIVITY_TYPES = [
  "created",
  "status_changed",
  "note_added",
  "email_admin",
  "email_client",
  "archived",
  "unarchived",
] as const;

export const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
  new: "New",
  in_review: "In Review",
  contacted: "Contacted",
  in_progress: "In Progress",
  completed: "Completed",
  rejected: "Rejected",
  client: "Client project",
  personal: "Personal project",
  internal_demo: "Internal demo",
};

/** Allowlisted public settings keys; everything else is hidden from public responses. */
export const PUBLIC_SETTINGS_KEYS = [
  "branding.companyName",
  "branding.tagline",
  "branding.logoMediaId",
  "seo.defaultTitle",
  "seo.defaultDescription",
  "contact.email",
  "contact.phone",
  "contact.socials",
  "payments.india.enabled",
  "payments.india.upiId",
  "payments.india.phonepeId",
  "payments.india.phonepeInstructions",
  "payments.india.paytmId",
  "payments.india.paytmInstructions",
  "payments.india.qrMediaId",
  "payments.international.enabled",
  "payments.international.paypalLink",
  "payments.international.paypalInstructions",
] as const;

export const PRIVATE_SETTINGS_KEYS = ["private.enquiryNotificationEmail"] as const;

export const ALL_SETTINGS_KEYS = [...PUBLIC_SETTINGS_KEYS, ...PRIVATE_SETTINGS_KEYS] as const;

export const DEFAULT_SETTINGS: Record<string, unknown> = {
  "branding.companyName": DEFAULT_COMPANY_NAME,
  "branding.tagline": "",
  "branding.logoMediaId": "",
  "seo.defaultTitle": "",
  "seo.defaultDescription": "",
  "contact.email": "",
  "contact.phone": "",
  "contact.socials": [],
  "payments.india.enabled": false,
  "payments.india.upiId": "",
  "payments.india.phonepeId": "",
  "payments.india.phonepeInstructions": "",
  "payments.india.paytmId": "",
  "payments.india.paytmInstructions": "",
  "payments.india.qrMediaId": "",
  "payments.international.enabled": false,
  "payments.international.paypalLink": "",
  "payments.international.paypalInstructions": "",
  "private.enquiryNotificationEmail": "",
};

export const API_VERSION = "v1";
export const DEFAULT_PAGE_LIMIT = 20;
export const MAX_PAGE_LIMIT = 100;

export const PUBLIC_ROUTES = [
  "/",
  "/services",
  "/services/[slug]",
  "/work",
  "/work/[slug]",
  "/about",
  "/team",
  "/insights",
  "/insights/[slug]",
  "/contact",
  "/privacy",
  "/terms",
] as const;

export const PRIVATE_ROUTES = ["/sign-in", "/account", "/admin", "/admin/:path*"] as const;
