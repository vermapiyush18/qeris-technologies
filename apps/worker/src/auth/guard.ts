import type { Env, ProfileRow, UserRow } from "../env.js";
import { ApiError } from "../http/errors.js";
import { newId, nowIso } from "../services/utils.js";
import { verifyRequestToken, type FirebaseClaims } from "./firebase.js";

async function findUserByUid(env: Env, uid: string): Promise<UserRow | null> {
  return env.DB.prepare("SELECT * FROM users WHERE firebase_uid = ?")
    .bind(uid)
    .first<UserRow>();
}

async function ensureProfile(env: Env, userId: string, now: string): Promise<ProfileRow> {
  await env.DB.prepare(
    `INSERT INTO user_profiles (user_id, display_name, bio, country, created_at, updated_at)
     VALUES (?, '', '', '', ?, ?)
     ON CONFLICT(user_id) DO NOTHING`,
  )
    .bind(userId, now, now)
    .run();
  const profile = await env.DB.prepare("SELECT * FROM user_profiles WHERE user_id = ?")
    .bind(userId)
    .first<ProfileRow>();
  if (!profile) throw new ApiError(500, "INTERNAL_ERROR", "Could not load the user profile.");
  return profile;
}

export async function upsertSessionUser(
  env: Env,
  claims: FirebaseClaims,
): Promise<{ user: UserRow; profile: ProfileRow }> {
  const now = nowIso();
  let user = await findUserByUid(env, claims.uid);

  if (!user) {
    const id = newId();
    try {
      await env.DB.prepare(
        `INSERT INTO users (id, firebase_uid, email, role, status, created_at, updated_at, last_sign_in_at)
         VALUES (?, ?, ?, 'user', 'active', ?, ?, ?)`,
      )
        .bind(id, claims.uid, claims.email ?? "", now, now, now)
        .run();
    } catch {
      // Another request may have created the row first; fall through to lookup.
    }
    user = await findUserByUid(env, claims.uid);
    if (!user) throw new ApiError(500, "INTERNAL_ERROR", "Could not create the user account.");
  }

  if (user.status === "disabled") {
    throw new ApiError(403, "ACCOUNT_DISABLED", "This account has been disabled.");
  }

  if (claims.email && claims.email !== user.email) {
    await env.DB.prepare("UPDATE users SET email = ?, updated_at = ? WHERE id = ?")
      .bind(claims.email, now, user.id)
      .run();
  }

  await env.DB.prepare(
    "UPDATE users SET last_sign_in_at = ?, updated_at = ? WHERE id = ?",
  )
    .bind(now, now, user.id)
    .run();

  const updated = await findUserByUid(env, claims.uid);
  if (!updated) throw new ApiError(500, "INTERNAL_ERROR", "Could not load the user account.");
  const profile = await ensureProfile(env, updated.id, now);
  return { user: updated, profile };
}

export async function requireSessionUser(
  request: Request,
  env: Env,
): Promise<{ user: UserRow; profile: ProfileRow }> {
  const claims = await verifyRequestToken(request, env);
  return upsertSessionUser(env, claims);
}

export async function requireOwner(
  request: Request,
  env: Env,
): Promise<UserRow> {
  const claims = await verifyRequestToken(request, env);
  const user = await findUserByUid(env, claims.uid);
  if (!user) {
    throw new ApiError(403, "FORBIDDEN", "This account does not have admin access.");
  }
  if (user.status === "disabled") {
    throw new ApiError(403, "ACCOUNT_DISABLED", "This account has been disabled.");
  }
  if (user.role !== "owner") {
    throw new ApiError(403, "FORBIDDEN", "This account does not have admin access.");
  }
  return user;
}
