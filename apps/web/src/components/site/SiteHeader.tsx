"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { SITE_NAV, type PublicSettings } from "@company/shared";
import { useAuth } from "@/components/auth/AuthProvider";
import { BrandLockup } from "@/components/site/BrandMark";
import { initials } from "@/lib/format";

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M4 8h16M4 13h11M4 18h16" />
    </svg>
  );
}

function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Wordmark({
  settings,
  onClick,
}: {
  settings: PublicSettings;
  onClick?: () => void;
}) {
  return (
    <Link href="/" className="wordmark" onClick={onClick}>
      <BrandLockup companyName={settings.branding.companyName} />
      <span className="sr-only"> — home</span>
    </Link>
  );
}

function AccountMenu() {
  const { configured, loading, user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!configured) {
    return (
      <Link href="/sign-in" className="account-signin">
        Sign in
      </Link>
    );
  }

  if (loading) {
    return (
      <span className="account-signin muted" aria-live="polite">
        Checking…
      </span>
    );
  }

  if (!user) {
    return (
      <Link href="/sign-in" className="account-signin">
        Sign in
      </Link>
    );
  }

  return (
    <div className="account" ref={ref}>
      <button
        type="button"
        ref={buttonRef}
        className="account-trigger"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="avatar" aria-hidden="true">
          {initials(user.displayName || user.email)}
        </span>
        <span className="hide-mobile">Account</span>
      </button>
      {open ? (
        <div className="account-menu" role="menu">
          <div className="account-menu-email">{user.email}</div>
          <Link href="/account" role="menuitem" onClick={() => setOpen(false)}>
            Account settings
          </Link>
          {user.role === "owner" ? (
            <Link href="/admin" role="menuitem" onClick={() => setOpen(false)}>
              Admin dashboard
            </Link>
          ) : null}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              void signOut();
            }}
          >
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}

function MobileDrawer({
  open,
  onClose,
  settings,
  pathname,
}: {
  open: boolean;
  onClose: () => void;
  settings: PublicSettings;
  pathname: string;
}) {
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const previousFocus = useRef<Element | null>(null);
  const [rendered, setRendered] = useState(open);

  useEffect(() => {
    if (open) {
      setRendered(true);
      return;
    }
    if (!rendered) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced) {
      setRendered(false);
      return;
    }
    const timeout = window.setTimeout(() => setRendered(false), 280);
    return () => window.clearTimeout(timeout);
  }, [open, rendered]);

  useEffect(() => {
    if (!open) return;
    previousFocus.current = document.activeElement;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "Tab" && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus.current instanceof HTMLElement) previousFocus.current.focus();
    };
  }, [open, onClose]);

  if ((!rendered && !open) || typeof document === "undefined") return null;
  const closing = !open;

  return createPortal(
    <div
      className={`mobile-drawer-backdrop${closing ? " is-closing" : ""}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        id="site-mobile-navigation"
        className="mobile-drawer"
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Site navigation"
        aria-hidden={closing || undefined}
      >
        <div className="drawer-atmosphere" aria-hidden="true" />
        <div className="drawer-head">
          <Wordmark settings={settings} onClick={onClose} />
          <button
            type="button"
            className="icon-btn drawer-close"
            onClick={onClose}
            aria-label="Close navigation"
            ref={closeRef}
          >
            <CloseIcon />
          </button>
        </div>
        <nav className="mobile-nav" aria-label="Mobile navigation">
          {SITE_NAV.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              className={isActivePath(pathname, item.href) ? "is-active" : undefined}
              aria-current={isActivePath(pathname, item.href) ? "page" : undefined}
              onClick={onClose}
              style={{ "--nav-index": index } as CSSProperties}
            >
              <span className="mobile-nav-index" aria-hidden="true">
                {String(index).padStart(2, "0")}
              </span>
              {item.label}
            </Link>
          ))}
          <Link
            href="/team"
            className={isActivePath(pathname, "/team") ? "is-active" : undefined}
            aria-current={isActivePath(pathname, "/team") ? "page" : undefined}
            onClick={onClose}
            style={{ "--nav-index": SITE_NAV.length } as CSSProperties}
          >
            <span className="mobile-nav-index" aria-hidden="true">
              {String(SITE_NAV.length).padStart(2, "0")}
            </span>
            Team
          </Link>
        </nav>
        <div className="drawer-footer">
          <Link href="/contact" className="btn btn-primary btn-block" onClick={onClose}>
            Start a Project
          </Link>
          <div className="cluster-between">
            <span className="drawer-note">Independent digital technology company</span>
            <Link href="/sign-in" className="text-link" onClick={onClose}>
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function SiteHeader({ settings }: { settings: PublicSettings }) {
  const pathname = usePathname() ?? "/";
  const headerRef = useRef<HTMLElement | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    let frame = 0;
    let lastProgress = -1;
    const update = () => {
      frame = 0;
      const progress = Math.min(1, Math.max(0, window.scrollY / 150));
      if (Math.abs(progress - lastProgress) < 0.002) return;
      lastProgress = progress;
      header.style.setProperty("--nav-progress", progress.toFixed(3));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [pathname]);

  const desktopNav = SITE_NAV.filter((item) => item.href !== "/");

  return (
    <header ref={headerRef} className="site-header">
      <div className="container header-inner">
        <Wordmark settings={settings} />
        <nav className="desktop-nav" aria-label="Primary">
          <ul className="nav-list">
            {desktopNav.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`nav-link${active ? " is-active" : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="header-actions">
          <Link href="/contact" className="header-cta">
            <span>Start a Project</span>
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </Link>
          <AccountMenu />
          <button
            type="button"
            className="icon-btn menu-btn"
            aria-label="Open navigation"
            aria-controls="site-mobile-navigation"
            aria-haspopup="dialog"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <span className="menu-btn-label">Menu</span>
            <MenuIcon />
          </button>
        </div>
      </div>
      <span className="header-hairline" aria-hidden="true" />
      <MobileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        settings={settings}
        pathname={pathname}
      />
    </header>
  );
}
