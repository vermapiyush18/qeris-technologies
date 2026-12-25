import {
  ALL_SETTINGS_KEYS,
  DEFAULT_SETTINGS,
  type PublicSettings,
  type SocialLink,
} from "@company/shared";
import type { Env, UserRow } from "../env.js";
import { mediaUrl, nowIso, parseJson } from "./utils.js";
import { writeAudit } from "./audit.js";

interface SettingRow {
  key: string;
  value: string;
}

export async function getFlatSettings(env: Env): Promise<Record<string, unknown>> {
  const rows = await env.DB.prepare("SELECT key, value FROM site_settings").all<SettingRow>();
  const settings: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const row of rows.results) {
    if (!(ALL_SETTINGS_KEYS as readonly string[]).includes(row.key)) continue;
    settings[row.key] = parseJson(row.value, DEFAULT_SETTINGS[row.key]);
  }
  return settings;
}

async function mediaUrlById(env: Env, id: string): Promise<string | null> {
  if (!id) return null;
  const row = await env.DB.prepare("SELECT id, object_key FROM media_assets WHERE id = ?")
    .bind(id)
    .first<{ id: string; object_key: string }>();
  if (!row) return null;
  return mediaUrl(row.id, row.object_key, env);
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function enabled(value: unknown): boolean {
  return value === true;
}

export function mapPublicSettings(
  settings: Record<string, unknown>,
  urls: { logoUrl: string | null; qrUrl: string | null },
): PublicSettings {
  const rawSocials = Array.isArray(settings["contact.socials"])
    ? (settings["contact.socials"] as unknown[])
    : [];
  const socials: SocialLink[] = rawSocials
    .filter(
      (item): item is { label: string; url: string } =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as { label?: unknown }).label === "string" &&
        typeof (item as { url?: unknown }).url === "string",
    )
    .map((item) => ({ label: item.label, url: item.url }));

  const indiaEnabled = enabled(settings["payments.india.enabled"]);
  const india = {
    upiId: text(settings["payments.india.upiId"]),
    phonepeId: text(settings["payments.india.phonepeId"]),
    phonepeInstructions: text(settings["payments.india.phonepeInstructions"]),
    paytmId: text(settings["payments.india.paytmId"]),
    paytmInstructions: text(settings["payments.india.paytmInstructions"]),
    qrMediaId: text(settings["payments.india.qrMediaId"]),
  };
  const indiaPresent = Boolean(india.upiId || india.phonepeId || india.paytmId || india.qrMediaId);

  const paypalLink = text(settings["payments.international.paypalLink"]);
  const internationalEnabled = enabled(settings["payments.international.enabled"]) && Boolean(paypalLink);

  return {
    branding: {
      companyName: text(settings["branding.companyName"]) || "[COMPANY_NAME]",
      tagline: text(settings["branding.tagline"]),
      logoMediaId: text(settings["branding.logoMediaId"]),
      logoUrl: urls.logoUrl,
    },
    seo: {
      defaultTitle: text(settings["seo.defaultTitle"]),
      defaultDescription: text(settings["seo.defaultDescription"]),
    },
    contact: {
      email: text(settings["contact.email"]),
      phone: text(settings["contact.phone"]),
      socials,
    },
    payments: {
      india:
        indiaEnabled && indiaPresent
          ? { enabled: true, ...india, qrUrl: urls.qrUrl }
          : null,
      international:
        internationalEnabled
          ? {
              enabled: true,
              paypalLink,
              paypalInstructions: text(settings["payments.international.paypalInstructions"]),
            }
          : null,
    },
  };
}

export async function buildPublicSettings(env: Env): Promise<PublicSettings> {
  const settings = await getFlatSettings(env);
  const logoMediaId = text(settings["branding.logoMediaId"]);
  const qrMediaId = text(settings["payments.india.qrMediaId"]);
  const [logoUrl, qrUrl] = await Promise.all([
    mediaUrlById(env, logoMediaId),
    mediaUrlById(env, qrMediaId),
  ]);
  return mapPublicSettings(settings, { logoUrl, qrUrl });
}

export async function applySettingsPatch(
  env: Env,
  patch: Record<string, unknown>,
  actor: UserRow,
): Promise<Record<string, unknown>> {
  const before = await getFlatSettings(env);
  const now = nowIso();
  const changed: string[] = [];
  const statements: D1PreparedStatement[] = [];

  for (const [key, value] of Object.entries(patch)) {
    if (!(ALL_SETTINGS_KEYS as readonly string[]).includes(key)) continue;
    const serialized = JSON.stringify(value);
    if (JSON.stringify(before[key]) === serialized) continue;
    changed.push(key);
    statements.push(
      env.DB.prepare(
        `INSERT INTO site_settings (key, value, updated_at, updated_by)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
      ).bind(key, serialized, now, actor.id),
    );
  }

  if (statements.length > 0) {
    await env.DB.batch(statements);
    await writeAudit(env, {
      actor,
      action: "settings.updated",
      entityType: "settings",
      entityId: null,
      summary: `Updated ${changed.length} setting${changed.length === 1 ? "" : "s"}`,
      metadata: { keys: changed },
    });
  }

  return getFlatSettings(env);
}

export async function getSettingString(
  env: Env,
  key: string,
  fallback = "",
): Promise<string> {
  const settings = await getFlatSettings(env);
  return text(settings[key]) || fallback;
}
