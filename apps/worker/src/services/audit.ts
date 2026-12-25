import type { Env, UserRow } from "../env.js";
import { newId, nowIso, parseJson } from "./utils.js";

export interface AuditInput {
  actor: UserRow | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
}

export async function writeAudit(env: Env, input: AuditInput): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO audit_logs (id, actor_user_id, actor_email, action, entity_type, entity_id, summary, metadata, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      newId(),
      input.actor?.id ?? null,
      input.actor?.email ?? "system",
      input.action,
      input.entityType,
      input.entityId ?? null,
      input.summary,
      JSON.stringify(input.metadata ?? {}),
      nowIso(),
    )
    .run();
}

export interface AuditRow {
  id: string;
  actor_user_id: string | null;
  actor_email: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  metadata: string;
  created_at: string;
}

export function mapAudit(row: AuditRow) {
  return {
    id: row.id,
    actorUserId: row.actor_user_id,
    actorEmail: row.actor_email,
    action: row.action,
    entityType: row.entity_type,
    entityId: row.entity_id,
    summary: row.summary,
    metadata: parseJson<Record<string, unknown>>(row.metadata, {}),
    createdAt: row.created_at,
  };
}

export async function listAudit(
  env: Env,
  filters: { entityType?: string; limit: number; offset: number },
): Promise<{ items: ReturnType<typeof mapAudit>[]; total: number }> {
  const where: string[] = [];
  const binds: unknown[] = [];
  if (filters.entityType) {
    where.push("entity_type = ?");
    binds.push(filters.entityType);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const totalRow = await env.DB.prepare(`SELECT COUNT(*) AS total FROM audit_logs ${whereSql}`)
    .bind(...binds)
    .first<{ total: number }>();
  const rows = await env.DB.prepare(
    `SELECT * FROM audit_logs ${whereSql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
  )
    .bind(...binds, filters.limit, filters.offset)
    .all<AuditRow>();
  return { items: rows.results.map(mapAudit), total: totalRow?.total ?? 0 };
}
