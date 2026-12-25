import {
  adminListQuerySchema,
  auditListQuerySchema,
  settingsPatchSchema,
  type AuditEntry,
  type OverviewResponse,
} from "@company/shared";
import { dataResponse } from "../../http/errors.js";
import { parseQuery, readJsonBody } from "../../http/request.js";
import type { RouteDefinition } from "../../router.js";
import { listAudit, mapAudit, type AuditRow } from "../../services/audit.js";
import { applySettingsPatch, getFlatSettings } from "../../services/settings.js";
import { mapEnquirySummary, type EnquiryRow } from "../../services/mappers.js";
import { parseInput } from "./helpers.js";

export const coreAdminRoutes: RouteDefinition[] = [
  {
    method: "GET",
    path: "/api/v1/admin/overview",
    auth: "owner",
    handler: async ({ env }) => {
      const [projectCounts, enquiryCounts, articleCounts, serviceCounts, mediaCount, recentActivity, recentEnquiries] =
        await Promise.all([
          env.DB.prepare(
            `SELECT COUNT(*) AS total,
                    COALESCE(SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END), 0) AS published,
                    COALESCE(SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END), 0) AS draft,
                    COALESCE(SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END), 0) AS archived
             FROM projects`,
          ).first<{ total: number; published: number; draft: number; archived: number }>(),
          env.DB.prepare(
            `SELECT COUNT(*) AS total,
                    COALESCE(SUM(CASE WHEN status = 'new' AND archived_at IS NULL THEN 1 ELSE 0 END), 0) AS new_count,
                    COALESCE(SUM(CASE WHEN status IN ('new','in_review','contacted','in_progress') AND archived_at IS NULL THEN 1 ELSE 0 END), 0) AS pending,
                    COALESCE(SUM(CASE WHEN archived_at IS NOT NULL THEN 1 ELSE 0 END), 0) AS archived
             FROM enquiries`,
          ).first<{ total: number; new_count: number; pending: number; archived: number }>(),
          env.DB.prepare(
            `SELECT COALESCE(SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END), 0) AS published,
                    COALESCE(SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END), 0) AS draft
             FROM articles`,
          ).first<{ published: number; draft: number }>(),
          env.DB.prepare(
            `SELECT COUNT(*) AS total,
                    COALESCE(SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END), 0) AS published
             FROM services`,
          ).first<{ total: number; published: number }>(),
          env.DB.prepare("SELECT COUNT(*) AS total FROM media_assets").first<{ total: number }>(),
          env.DB.prepare(
            "SELECT * FROM audit_logs ORDER BY created_at DESC, id DESC LIMIT 8",
          ).all<AuditRow>(),
          env.DB.prepare(
            "SELECT * FROM enquiries WHERE archived_at IS NULL ORDER BY created_at DESC, id DESC LIMIT 5",
          ).all<EnquiryRow>(),
        ]);

      const overview: OverviewResponse = {
        projects: {
          total: Number(projectCounts?.total ?? 0),
          published: Number(projectCounts?.published ?? 0),
          draft: Number(projectCounts?.draft ?? 0),
          archived: Number(projectCounts?.archived ?? 0),
        },
        enquiries: {
          new: Number(enquiryCounts?.new_count ?? 0),
          pending: Number(enquiryCounts?.pending ?? 0),
          archived: Number(enquiryCounts?.archived ?? 0),
          total: Number(enquiryCounts?.total ?? 0),
        },
        articles: {
          published: Number(articleCounts?.published ?? 0),
          draft: Number(articleCounts?.draft ?? 0),
        },
        services: {
          published: Number(serviceCounts?.published ?? 0),
          total: Number(serviceCounts?.total ?? 0),
        },
        media: { total: Number(mediaCount?.total ?? 0) },
        recentActivity: recentActivity.results.map((row) => mapAudit(row)),
        recentEnquiries: recentEnquiries.results.map(mapEnquirySummary),
      };
      return dataResponse(overview);
    },
  },
  {
    method: "GET",
    path: "/api/v1/admin/audit",
    auth: "owner",
    handler: async ({ env, url }) => {
      const query = parseQuery(url, auditListQuerySchema);
      const result = await listAudit(env, query);
      return dataResponse<AuditEntry[]>(result.items, {
        total: result.total,
        limit: query.limit,
        offset: query.offset,
      });
    },
  },
  {
    method: "GET",
    path: "/api/v1/admin/settings",
    auth: "owner",
    handler: async ({ env }) => dataResponse(await getFlatSettings(env)),
  },
  {
    method: "PATCH",
    path: "/api/v1/admin/settings",
    auth: "owner",
    handler: async ({ request, env, user }) => {
      if (!user) throw new Error("Owner context missing");
      const raw = await readJsonBody(request, 64 * 1024);
      const input = parseInput(settingsPatchSchema, raw);
      const updated = await applySettingsPatch(env, input, user);
      return dataResponse(updated);
    },
  },
];

export const coreAdminQuerySchemas = { adminListQuerySchema };
