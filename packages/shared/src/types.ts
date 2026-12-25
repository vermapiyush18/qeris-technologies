import type { AnimationKey } from "./animations";
import type {
  ContentStatus,
  EnquiryActivityType,
  EnquiryStatus,
  ProjectType,
  Role,
  UserStatus,
} from "./validation";

export type { AnimationKey };
export type { ContentStatus, EnquiryActivityType, EnquiryStatus, ProjectType, Role, UserStatus };

export interface ApiSuccess<T> {
  data: T;
  meta?: { total: number; limit: number; offset: number };
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    requestId: string;
  };
}

export interface SocialLink {
  label: string;
  url: string;
}

export interface MediaAsset {
  id: string;
  objectKey: string;
  filename: string;
  contentType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  title: string;
  altText: string;
  category: string;
  tags: string[];
  url: string;
  createdAt: string;
  updatedAt: string;
}

export interface MediaUsageReference {
  type: "project" | "service" | "article" | "team" | "testimonial" | "settings";
  id: string;
  title: string;
  status: string;
}

export interface ProjectCategory {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}

export interface ArticleCategory {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}

export interface TextBlock {
  title: string;
  body: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface ServiceSummary {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  summary: string;
  animationKey: AnimationKey;
  heroImageMediaId: string | null;
  heroImageUrl: string | null;
  status: ContentStatus;
  sortOrder: number;
  publishedAt: string | null;
}

export interface Service extends ServiceSummary {
  intro: string;
  problems: TextBlock[];
  solutions: TextBlock[];
  capabilities: TextBlock[];
  technologies: string[];
  approach: TextBlock[];
  faqs: FaqItem[];
  seoTitle: string;
  seoDescription: string;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceDetail extends Service {
  relatedProjects: ProjectSummary[];
}

export interface ProjectSummary {
  id: string;
  title: string;
  slug: string;
  categoryId: string | null;
  categoryName: string | null;
  projectType: ProjectType;
  shortDescription: string;
  coverMediaId: string | null;
  coverUrl: string | null;
  coverAltText: string | null;
  featured: boolean;
  publishedAt: string | null;
  status: ContentStatus;
  sortOrder: number;
  technologies: string[];
}

export interface ProjectGalleryItem {
  id: string;
  url: string;
  caption: string;
  altText: string;
  width: number | null;
  height: number | null;
}

export interface Project extends ProjectSummary {
  overview: string;
  problem: string;
  solution: string;
  approach: string;
  challenges: string;
  features: string[];
  outcomes: string[];
  videoUrl: string | null;
  liveUrl: string | null;
  repoUrl: string | null;
  seoTitle: string;
  seoDescription: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectDetail extends Project {
  gallery: ProjectGalleryItem[];
  serviceIds: string[];
  linkedServices: ServiceSummary[];
}

export interface ArticleSummary {
  id: string;
  title: string;
  slug: string;
  authorName: string;
  categoryId: string | null;
  categoryName: string | null;
  coverMediaId: string | null;
  coverUrl: string | null;
  coverAltText: string | null;
  summary: string;
  seoTitle: string;
  seoDescription: string;
  status: ContentStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Article extends ArticleSummary {
  bodyMarkdown: string;
  relatedArticles: ArticleSummary[];
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  skills: string[];
  imageMediaId: string | null;
  imageUrl: string | null;
  imageAltText: string | null;
  socials: SocialLink[];
  status: ContentStatus;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Testimonial {
  id: string;
  quote: string;
  authorName: string;
  authorRole: string;
  company: string;
  avatarMediaId: string | null;
  avatarUrl: string | null;
  avatarAltText: string | null;
  projectId: string | null;
  sourceUrl: string | null;
  consentConfirmed: boolean;
  status: ContentStatus;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface EnquirySummary {
  id: string;
  referenceCode: string;
  fullName: string;
  email: string;
  country: string;
  serviceId: string | null;
  serviceName: string;
  budgetRange: string;
  status: EnquiryStatus;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Enquiry extends EnquirySummary {
  projectDescription: string;
  referenceLinks: string[];
  privacyConsentAt: string;
}

export interface EnquiryNote {
  id: string;
  enquiryId: string;
  authorUserId: string | null;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface EnquiryActivity {
  id: string;
  enquiryId: string;
  type: EnquiryActivityType;
  summary: string;
  detail: Record<string, unknown>;
  actorUserId: string | null;
  createdAt: string;
}

export interface EnquiryDetail extends Enquiry {
  notes: EnquiryNote[];
  activity: EnquiryActivity[];
}

export type NotificationStatus = "sent" | "failed" | "not_configured" | "previously_processed";

export interface EnquiryCreateResult {
  referenceCode: string;
  createdAt: string;
  duplicate?: boolean;
  notifications: {
    admin: NotificationStatus;
    client: NotificationStatus;
  };
}

export interface AuditEntry {
  id: string;
  actorUserId: string | null;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface PublicSettings {
  branding: {
    companyName: string;
    tagline: string;
    logoMediaId: string;
    logoUrl: string | null;
  };
  seo: {
    defaultTitle: string;
    defaultDescription: string;
  };
  contact: {
    email: string;
    phone: string;
    socials: SocialLink[];
  };
  payments: {
    india: {
      enabled: boolean;
      upiId: string;
      phonepeId: string;
      phonepeInstructions: string;
      paytmId: string;
      paytmInstructions: string;
      qrMediaId: string;
      qrUrl: string | null;
    } | null;
    international: {
      enabled: boolean;
      paypalLink: string;
      paypalInstructions: string;
    } | null;
  };
}

/** Flat dotted-key settings map returned by GET /api/v1/admin/settings. */
export type AdminSettings = Record<string, unknown>;

export interface MeResponse {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  profile: {
    displayName: string;
    bio: string;
    country: string;
  };
  configured?: boolean;
}

export interface OverviewResponse {
  projects: { total: number; published: number; draft: number; archived: number };
  enquiries: { new: number; pending: number; archived: number; total: number };
  articles: { published: number; draft: number };
  services: { published: number; total: number };
  media: { total: number };
  recentActivity: AuditEntry[];
  recentEnquiries: EnquirySummary[];
}
