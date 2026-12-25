"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { BrandMark } from "@/components/site/BrandMark";
import { apiFetch, type ApiEnvelope } from "@/lib/api";
import { PUBLIC_API_URL } from "@/lib/config";
import { AdminApiContext, type AdminApiContextValue, type AdminRequestOptions } from "./AdminContext";

const NAV_SECTIONS: Array<{
  label: string;
  links: Array<{ href: string; label: string }>;
}> = [
  {
    label: "Overview",
    links: [{ href: "/admin", label: "Dashboard" }],
  },
  {
    label: "Content",
    links: [
      { href: "/admin/services", label: "Services" },
      { href: "/admin/projects", label: "Projects" },
      { href: "/admin/insights", label: "Insights" },
      { href: "/admin/media", label: "Media" },
      { href: "/admin/team", label: "Team" },
      { href: "/admin/testimonials", label: "Testimonials" },
    ],
  },
  {
    label: "Operations",
    links: [
      { href: "/admin/enquiries", label: "Enquiries" },
      { href: "/admin/settings", label: "Settings" },
      { href: "/admin/audit", label: "Audit log" },
    ],
  },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function pageTitle(pathname: string): string {
  if (pathname === "/admin") return "Overview";
  const match = NAV_SECTIONS.flatMap((section) => section.links).find((link) =>
    isActive(pathname, link.href),
  );
  return match?.label ?? "Admin";
}

export function AdminFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/admin";
  const { configured, loading, user, error, signOut, getIdToken } = useAuth();
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!navOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNavOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [navOpen]);

  const requestEnvelope = useCallback(
    async <T,>(path: string, options: AdminRequestOptions = {}): Promise<ApiEnvelope<T>> => {
      const token = await getIdToken();
      if (!token) {
        throw new Error("Your session has expired. Sign in again to continue.");
      }
      return apiFetch<T>(PUBLIC_API_URL, path, {
        method: options.method,
        body: options.body,
        signal: options.signal,
        token,
      });
    },
    [getIdToken],
  );

  const api = useMemo<AdminApiContextValue>(
    () => ({
      requestEnvelope,
      request: async <T,>(path: string, options?: AdminRequestOptions): Promise<T> => {
        const envelope = await requestEnvelope<T>(path, options);
        return envelope.data;
      },
    }),
    [requestEnvelope],
  );

  if (!configured) {
    return (
      <main className="admin-gate">
        <div className="admin-gate-card">
          <span className="status-badge status-draft">Admin</span>
          <h1>Admin sign-in is not configured</h1>
          <p className="body-copy">
            The Firebase web configuration is not set for this environment, so the
            owner dashboard cannot be opened. Browsing the public site and sending an
            enquiry do not depend on sign-in.
          </p>
          <div className="link-row">
            <Link href="/" className="btn btn-primary">
              Back to site
            </Link>
            <Link href="/contact" className="btn btn-secondary">
              Contact page
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="admin-gate">
        <div className="admin-gate-card">
          <h1>Checking admin access</h1>
          <p className="loading-state" role="status" aria-live="polite">
            Verifying your session…
          </p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="admin-gate">
        <div className="admin-gate-card">
          <span className="status-badge status-draft">Owner only</span>
          <h1>Sign in to open the dashboard</h1>
          <p className="body-copy">
            The admin dashboard is restricted to the site owner. Sign in with the
            owner account that was provisioned for this deployment.
          </p>
          {error ? (
            <div className="notice notice-warn" role="alert">
              {error}
            </div>
          ) : null}
          <div className="link-row">
            <Link href="/sign-in?next=/admin" className="btn btn-primary">
              Sign in
            </Link>
            <Link href="/" className="btn btn-secondary">
              Back to site
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (user.role !== "owner") {
    return (
      <main className="admin-gate">
        <div className="admin-gate-card">
          <span className="status-badge status-rejected">403 · Not owner</span>
          <h1>Admin access is restricted</h1>
          <p className="body-copy">
            You are signed in as <strong>{user.email}</strong> with the normal user
            role. Only the site owner can view enquiries, content or settings. Admin
            access must be assigned server-side and cannot be granted from the site.
          </p>
          <div className="link-row">
            <Link href="/account" className="btn btn-secondary">
              Account settings
            </Link>
            <Link href="/" className="btn btn-secondary">
              Back to site
            </Link>
            <button type="button" className="btn btn-ghost" onClick={() => void signOut()}>
              Sign out
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <AdminApiContext.Provider value={api}>
      <div className="admin-shell">
        {navOpen ? (
          <button
            type="button"
            className="admin-sidebar-backdrop"
            aria-label="Close navigation"
            onClick={() => setNavOpen(false)}
          />
        ) : null}
        <aside className={`admin-sidebar${navOpen ? " is-open" : ""}`} aria-label="Admin navigation">
          <div className="admin-sidebar-head">
            <Link href="/admin" className="admin-brand">
              <BrandMark className="brand-mark" />
              <span>Admin</span>
            </Link>
            <button
              type="button"
              className="icon-btn admin-sidebar-close"
              aria-label="Close navigation"
              onClick={() => setNavOpen(false)}
            >
              ×
            </button>
          </div>
          <nav className="admin-nav" aria-label="Dashboard sections">
            {NAV_SECTIONS.map((section, index) => (
              <div className={index === 0 ? undefined : "admin-nav-group"} key={section.label}>
                <div
                  className="form-label"
                  style={{ padding: "0.25rem 0.65rem", fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--muted)" }}
                >
                  {section.label}
                </div>
                {section.links.map((link) => {
                  const active = isActive(pathname, link.href);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={active ? "is-active" : undefined}
                      aria-current={active ? "page" : undefined}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
          <div className="admin-sidebar-footer">
            <span style={{ overflowWrap: "anywhere" }}>{user.email}</span>
            <Link href="/">View public site</Link>
            <button type="button" onClick={() => void signOut()}>
              Sign out
            </button>
          </div>
        </aside>
        <div className="admin-main">
          <header className="admin-topbar">
            <div className="admin-topbar-left">
              <button
                type="button"
                className="icon-btn admin-mobile-toggle"
                aria-label="Open admin navigation"
                aria-expanded={navOpen}
                onClick={() => setNavOpen(true)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              </button>
              <span className="admin-topbar-title">{pageTitle(pathname)}</span>
            </div>
            <div className="admin-topbar-right">
              <Link href="/" className="text-link small">
                View site
              </Link>
            </div>
          </header>
          <div className="admin-content">{children}</div>
        </div>
      </div>
    </AdminApiContext.Provider>
  );
}
