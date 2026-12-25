import {
  adminListQuerySchema,
  teamInputSchema,
  teamUpdateSchema,
} from "@company/shared";
import type { Env, UserRow } from "../../env.js";
import { ApiError, dataResponse } from "../../http/errors.js";
import { parseQuery, readJsonBody } from "../../http/request.js";
import type { RouteDefinition } from "../../router.js";
import { writeAudit } from "../../services/audit.js";
import { mapTeamMember, type TeamRow } from "../../services/mappers.js";
import { containsText, newId, nowIso } from "../../services/utils.js";
import {
  assertReferenceExists,
  nullableId,
  parseInput,
  requireRow,
} from "./helpers.js";

const TEAM_SELECT = `SELECT t.*, m.object_key AS image_object_key, m.alt_text AS image_alt_text
  FROM team_members t LEFT JOIN media_assets m ON m.id = t.image_media_id`;

async function loadTeamMember(env: Env, id: string): Promise<TeamRow> {
  return requireRow<TeamRow>(env, `${TEAM_SELECT} WHERE t.id = ?`, id, "Team member");
}

function parseStringArray(value: string): string[] {
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

async function saveTeamMember(
  env: Env,
  actor: UserRow,
  existing: TeamRow | null,
  input: Partial<{
    name: string;
    role: string;
    bio: string;
    skills: string[];
    imageMediaId: string | null;
    socials: Array<{ label: string; url: string }>;
    status: string;
    sortOrder: number;
  }>,
): Promise<TeamRow> {
  const nextImageId =
    input.imageMediaId !== undefined ? nullableId(input.imageMediaId) : (existing?.image_media_id ?? null);
  if (input.imageMediaId !== undefined) {
    await assertReferenceExists(env, "media_assets", nextImageId, "imageMediaId", "Image");
  }
  const now = nowIso();
  if (!existing) {
    const id = newId();
    await env.DB.prepare(
      `INSERT INTO team_members
       (id, name, role, bio, skills, image_media_id, socials, status, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        id,
        input.name!,
        input.role!,
        input.bio ?? "",
        JSON.stringify(input.skills ?? []),
        nextImageId,
        JSON.stringify(input.socials ?? []),
        input.status ?? "draft",
        input.sortOrder ?? 0,
        now,
        now,
      )
      .run();
    await writeAudit(env, {
      actor,
      action: "team.created",
      entityType: "team",
      entityId: id,
      summary: `Created team member: ${input.name}`,
      metadata: { status: input.status ?? "draft" },
    });
    return loadTeamMember(env, id);
  }

  const merged = {
    name: input.name ?? existing.name,
    role: input.role ?? existing.role,
    bio: input.bio ?? existing.bio,
    skills: input.skills ?? parseStringArray(existing.skills),
    imageMediaId: nextImageId,
    socials: input.socials ?? (JSON.parse(existing.socials) as Array<{ label: string; url: string }>),
    status: input.status ?? existing.status,
    sortOrder: input.sortOrder ?? existing.sort_order,
  };
  await env.DB.prepare(
    `UPDATE team_members SET name = ?, role = ?, bio = ?, skills = ?, image_media_id = ?, socials = ?,
      status = ?, sort_order = ?, updated_at = ? WHERE id = ?`,
  )
    .bind(
      merged.name,
      merged.role,
      merged.bio,
      JSON.stringify(merged.skills),
      merged.imageMediaId,
      JSON.stringify(merged.socials),
      merged.status,
      merged.sortOrder,
      now,
      existing.id,
    )
    .run();
  await writeAudit(env, {
    actor,
    action: "team.updated",
    entityType: "team",
    entityId: existing.id,
    summary: `Updated team member: ${merged.name}`,
    metadata: { status: merged.status },
  });
  return loadTeamMember(env, existing.id);
}

export const teamAdminRoutes: RouteDefinition[] = [
  {
    method: "GET",
    path: "/api/v1/admin/team",
    auth: "owner",
    handler: async ({ env, url }) => {
      const query = parseQuery(url, adminListQuerySchema);
      const where: string[] = [];
      const binds: unknown[] = [];
      if (query.status) {
        where.push("t.status = ?");
        binds.push(query.status);
      }
      if (query.q) {
        where.push(`(${containsText("t.name")} OR ${containsText("t.role")})`);
        binds.push(query.q, query.q);
      }
      const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const totalRow = await env.DB.prepare(
        `SELECT COUNT(*) AS total FROM team_members t ${whereSql}`,
      )
        .bind(...binds)
        .first<{ total: number }>();
      const rows = await env.DB.prepare(
        `${TEAM_SELECT} ${whereSql} ORDER BY t.sort_order ASC, t.name ASC LIMIT ? OFFSET ?`,
      )
        .bind(...binds, query.limit, query.offset)
        .all<TeamRow>();
      return dataResponse(rows.results.map((row) => mapTeamMember(row, env)), {
        total: totalRow?.total ?? 0,
        limit: query.limit,
        offset: query.offset,
      });
    },
  },
  {
    method: "POST",
    path: "/api/v1/admin/team",
    auth: "owner",
    handler: async ({ request, env, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const raw = await readJsonBody(request, 64 * 1024);
      const input = parseInput(teamInputSchema, raw);
      const row = await saveTeamMember(env, user, null, input);
      return dataResponse(mapTeamMember(row, env), undefined, { status: 201 });
    },
  },
  {
    method: "GET",
    path: "/api/v1/admin/team/:id",
    auth: "owner",
    handler: async ({ env, params }) =>
      dataResponse(mapTeamMember(await loadTeamMember(env, params.id!), env)),
  },
  {
    method: "PATCH",
    path: "/api/v1/admin/team/:id",
    auth: "owner",
    handler: async ({ request, env, params, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const existing = await loadTeamMember(env, params.id!);
      const raw = await readJsonBody(request, 64 * 1024);
      const input = parseInput(teamUpdateSchema, raw);
      const row = await saveTeamMember(env, user, existing, input);
      return dataResponse(mapTeamMember(row, env));
    },
  },
  {
    method: "DELETE",
    path: "/api/v1/admin/team/:id",
    auth: "owner",
    handler: async ({ env, params, user }) => {
      if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
      const existing = await loadTeamMember(env, params.id!);
      if (existing.status === "published") {
        throw new ApiError(
          409,
          "PUBLISHED_CONTENT",
          "Unpublish or archive this team member before deleting them.",
        );
      }
      await env.DB.prepare("DELETE FROM team_members WHERE id = ?").bind(existing.id).run();
      await writeAudit(env, {
        actor: user,
        action: "team.deleted",
        entityType: "team",
        entityId: existing.id,
        summary: `Deleted team member: ${existing.name}`,
      });
      return dataResponse({ deleted: true });
    },
  },
];
