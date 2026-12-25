export interface Env {
  DB: D1Database;
  MEDIA: R2Bucket;
  ENVIRONMENT: string;
  FIREBASE_PROJECT_ID: string;
  WEB_ORIGINS: string;
  R2_PUBLIC_BASE_URL: string;
  EMAIL_FROM?: string;
  ADMIN_NOTIFICATION_EMAIL?: string;
  RESEND_API_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  RATE_LIMIT_SALT?: string;
  FIREBASE_JWKS_JSON?: string;
}

export interface UserRow {
  id: string;
  firebase_uid: string;
  email: string;
  role: "user" | "owner";
  status: "active" | "disabled";
  created_at: string;
  updated_at: string;
  last_sign_in_at: string | null;
}

export interface ProfileRow {
  user_id: string;
  display_name: string;
  bio: string;
  country: string;
  created_at: string;
  updated_at: string;
}

export interface AuthContext {
  user: UserRow;
  profile: ProfileRow;
}
