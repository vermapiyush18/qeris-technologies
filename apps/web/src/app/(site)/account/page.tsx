"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import type { MeResponse } from "@company/shared";
import { useAuth } from "@/components/auth/AuthProvider";
import { apiRequest, getErrorMessage } from "@/lib/api";
import { PUBLIC_API_URL } from "@/lib/config";
import { DEFAULT_SETTINGS_UNCONFIGURED_NOTE } from "@/lib/defaults";

export default function AccountPage() {
  const { configured, loading, user, getIdToken, refreshMe, signOut, error: authError } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [country, setCountry] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.profile.displayName);
    setCountry(user.profile.country);
    setBio(user.profile.bio);
  }, [user]);

  if (!configured) {
    return (
      <div className="container auth-wrap">
        <div className="auth-card">
          <h1>Account</h1>
          <div className="notice notice-info">{DEFAULT_SETTINGS_UNCONFIGURED_NOTE}</div>
          <Link href="/contact" className="text-link">
            Send an enquiry instead
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container auth-wrap">
        <div className="auth-card">
          <h1>Account</h1>
          <p className="loading-state" role="status">Loading your account…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container auth-wrap">
        <div className="auth-card">
          <h1>Account</h1>
          <p className="body-copy">Sign in to view or update your account profile.</p>
          {authError ? <div className="notice notice-warn">{authError}</div> : null}
          <div className="link-row">
            <Link href="/sign-in" className="btn btn-primary">
              Sign in
            </Link>
            <Link href="/" className="btn btn-secondary">
              Back to home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setSaveError(null);
    setSaveNotice(null);
    try {
      const token = await getIdToken();
      if (!token) throw new Error("Your session expired. Sign in again.");
      await apiRequest<MeResponse["profile"]>(PUBLIC_API_URL, "/me/profile", {
        method: "PATCH",
        token,
        body: {
          displayName: displayName.trim(),
          country: country.trim(),
          bio: bio.trim(),
        },
      });
      await refreshMe();
      setSaveNotice("Profile saved.");
    } catch (error) {
      setSaveError(getErrorMessage(error, "The profile could not be saved."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <h1 className="display page-title">Account</h1>
        <p className="page-lede">
          Update the profile attached to your sign-in. Your email and role are managed by
          the authentication service and cannot be changed here.
        </p>
      </div>
      <div className="account-layout">
        <section className="panel" aria-labelledby="account-profile-title">
          <h2 className="section-title-sm" id="account-profile-title" style={{ marginBottom: "1rem" }}>
            Profile
          </h2>
          {saveError ? (
            <div className="form-error-summary" role="alert" style={{ marginBottom: "1rem" }}>
              {saveError}
            </div>
          ) : null}
          {saveNotice ? (
            <div className="notice notice-success" role="status" style={{ marginBottom: "1rem" }}>
              {saveNotice}
            </div>
          ) : null}
          <form className="form-grid" onSubmit={handleSave}>
            <div className="form-field form-field-full">
              <label htmlFor="account-displayName">Display name</label>
              <input
                id="account-displayName"
                className="input"
                value={displayName}
                maxLength={80}
                onChange={(event) => setDisplayName(event.target.value)}
              />
            </div>
            <div className="form-field form-field-full">
              <label htmlFor="account-country">Country</label>
              <input
                id="account-country"
                className="input"
                value={country}
                maxLength={80}
                autoComplete="country-name"
                onChange={(event) => setCountry(event.target.value)}
              />
            </div>
            <div className="form-field form-field-full">
              <label htmlFor="account-bio">Short biography</label>
              <textarea
                id="account-bio"
                className="textarea textarea-sm"
                value={bio}
                maxLength={600}
                onChange={(event) => setBio(event.target.value)}
              />
              <p className="field-hint">Optional. Visible only to you and the site owner.</p>
            </div>
            <div className="form-actions form-field-full">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving…" : "Save profile"}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => void signOut()}>
                Sign out
              </button>
            </div>
          </form>
        </section>
        <aside className="panel" aria-labelledby="account-details-title">
          <h2 className="section-title-sm" id="account-details-title" style={{ marginBottom: "1rem" }}>
            Account details
          </h2>
          <dl className="kv-list">
            <div>
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd>{user.role === "owner" ? "Owner" : "User"}</dd>
            </div>
            <div>
              <dt>Account ID</dt>
              <dd>{user.id}</dd>
            </div>
          </dl>
          {user.role === "owner" ? (
            <div style={{ marginTop: "1.25rem" }}>
              <Link href="/admin" className="btn btn-secondary">
                Open admin dashboard
              </Link>
            </div>
          ) : (
            <p className="small muted" style={{ marginTop: "1.25rem" }}>
              Admin tools are restricted to the site owner. Normal accounts can browse,
              send enquiries and manage this profile.
            </p>
          )}
        </aside>
      </div>
      <div style={{ height: "clamp(2.5rem, 5vw, 4rem)" }} />
    </div>
  );
}
