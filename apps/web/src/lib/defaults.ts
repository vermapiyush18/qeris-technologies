import { DEFAULT_COMPANY_NAME, type PublicSettings } from "@company/shared";

export const FALLBACK_PUBLIC_SETTINGS: PublicSettings = {
  branding: {
    companyName: DEFAULT_COMPANY_NAME,
    tagline: "",
    logoMediaId: "",
    logoUrl: null,
  },
  seo: {
    defaultTitle: "",
    defaultDescription: "",
  },
  contact: {
    email: "",
    phone: "",
    socials: [],
  },
  payments: {
    india: null,
    international: null,
  },
};

export const DEFAULT_SETTINGS_UNCONFIGURED_NOTE =
  "Sign-in is not configured yet. You can still browse the site and send an enquiry.";
