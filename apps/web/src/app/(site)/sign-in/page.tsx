"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth, authErrorMessage } from "@/components/auth/AuthProvider";
import { DEFAULT_SETTINGS_UNCONFIGURED_NOTE } from "@/lib/defaults";
import { safeReturnPath } from "@/lib/safe-path";

type Mode = "signin" | "signup" | "reset";

export default function SignInPage() {
  const router = useRouter();
  const { configured, loading, user, signIn, signUp, resetPassword, signOut } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!configured) {
    return (
      <div className="container auth-wrap">
        <div className="auth-card">
          <h1>Sign in</h1>
          <div className="notice notice-info">
            {DEFAULT_SETTINGS_UNCONFIGURED_NOTE}
          </div>
          <p className="body-copy">
            Browsing the site and sending an enquiry never requires an account. Sign-in
            is used for the optional account area and the owner-only admin dashboard.
          </p>
          <div className="link-row">
            <Link href="/" className="btn btn-secondary">
              Back to home
            </Link>
            <Link href="/contact" className="btn btn-ghost">
              Send an enquiry
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container auth-wrap">
        <div className="auth-card">
          <h1>Sign in</h1>
          <p className="loading-state" role="status">Checking your session…</p>
        </div>
      </div>
    );
  }

  if (user) {
    return (
      <div className="container auth-wrap">
        <div className="auth-card">
          <h1>You are signed in</h1>
          <dl className="kv-list">
            <div>
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd>{user.role === "owner" ? "Owner (admin access)" : "User"}</dd>
            </div>
          </dl>
          <div className="link-row">
            <Link href="/account" className="btn btn-primary">
              Account settings
            </Link>
            {user.role === "owner" ? (
              <Link href="/admin" className="btn btn-secondary">
                Admin dashboard
              </Link>
            ) : null}
            <button type="button" className="btn btn-ghost" onClick={() => void signOut()}>
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const nextParam =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("next")
          : null;
      const destination = safeReturnPath(nextParam);
      if (mode === "signin") {
        await signIn(email.trim(), password);
        router.push(destination);
      } else if (mode === "signup") {
        if (displayName.trim().length < 2) {
          throw new Error("Enter your name (at least 2 characters).");
        }
        if (password.length < 6) {
          throw new Error("Use a password with at least 6 characters.");
        }
        await signUp(email.trim(), password, displayName.trim());
        router.push(destination);
      } else {
        if (!email.trim()) throw new Error("Enter your email address first.");
        await resetPassword(email.trim());
        setNotice("Password reset requested. If an account exists for that email, Firebase will send reset instructions.");
      }
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  return (
    <div className="container auth-wrap">
      <div className="auth-card">
        <div>
          <h1>{mode === "signup" ? "Create account" : mode === "reset" ? "Reset password" : "Sign in"}</h1>
          <p className="body-copy small" style={{ marginTop: "0.5rem" }}>
            Accounts are optional and only used for profile settings. Admin access is
            assigned separately by the site operator.
          </p>
        </div>
        {mode !== "reset" ? (
          <div className="auth-tabs" role="tablist" aria-label="Account mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              onClick={() => switchMode("signin")}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => switchMode("signup")}
            >
              Create account
            </button>
          </div>
        ) : null}
        {error ? (
          <div className="form-error-summary" role="alert">
            {error}
          </div>
        ) : null}
        {notice ? (
          <div className="notice notice-success" role="status">
            {notice}
          </div>
        ) : null}
        <form className="stack" onSubmit={handleSubmit} noValidate>
          {mode === "signup" ? (
            <div className="form-field">
              <label htmlFor="auth-name">Display name</label>
              <input
                id="auth-name"
                name="displayName"
                className="input"
                autoComplete="name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                required
              />
            </div>
          ) : null}
          <div className="form-field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              name="email"
              type="email"
              className="input"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          {mode !== "reset" ? (
            <div className="form-field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                name="password"
                type="password"
                className="input"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={6}
                required
              />
              {mode === "signup" ? (
                <p className="field-hint">At least 6 characters. New accounts receive the normal user role.</p>
              ) : null}
            </div>
          ) : (
            <p className="field-hint">Enter your email above and request a reset message.</p>
          )}
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy
                ? "Working…"
                : mode === "signup"
                  ? "Create account"
                  : mode === "reset"
                    ? "Send reset email"
                    : "Sign in"}
            </button>
          </div>
        </form>
        <div className="auth-links">
          {mode === "signin" ? (
            <button type="button" className="text-link" style={{ border: 0, background: "none", padding: 0 }} onClick={() => switchMode("reset")}>
              Forgot password?
            </button>
          ) : (
            <button type="button" className="text-link" style={{ border: 0, background: "none", padding: 0 }} onClick={() => switchMode("signin")}>
              Back to sign in
            </button>
          )}
          <Link href="/" className="text-link">
            Back to site
          </Link>
        </div>
      </div>
    </div>
  );
}
