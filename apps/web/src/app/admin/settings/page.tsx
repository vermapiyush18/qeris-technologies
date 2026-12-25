"use client";

import { useState, type FormEvent } from "react";
import type { SocialLink } from "@company/shared";
import { SocialsEditor } from "@/components/admin/editors";
import { MediaField } from "@/components/admin/MediaPicker";
import {
  ErrorNotice,
  LoadingState,
  PageHead,
  useAdminQuery,
} from "@/components/admin/ui";
import { FieldError, useAdminSave } from "@/components/admin/forms";

interface SettingsForm {
  companyName: string;
  tagline: string;
  logoMediaId: string;
  seoTitle: string;
  seoDescription: string;
  contactEmail: string;
  contactPhone: string;
  socials: SocialLink[];
  indiaEnabled: boolean;
  upiId: string;
  phonepeId: string;
  phonepeInstructions: string;
  paytmId: string;
  paytmInstructions: string;
  qrMediaId: string;
  intlEnabled: boolean;
  paypalLink: string;
  paypalInstructions: string;
  privateEmail: string;
}

function str(data: Record<string, unknown>, key: string): string {
  const value = data[key];
  return typeof value === "string" ? value : "";
}

function bool(data: Record<string, unknown>, key: string): boolean {
  return data[key] === true;
}

function socials(data: Record<string, unknown>, key: string): SocialLink[] {
  const value = data[key];
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (item): item is { label: string; url: string } =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as { label?: unknown }).label === "string" &&
        typeof (item as { url?: unknown }).url === "string",
    )
    .map((item) => ({ label: item.label, url: item.url }));
}

function formFrom(data: Record<string, unknown>): SettingsForm {
  return {
    companyName: str(data, "branding.companyName"),
    tagline: str(data, "branding.tagline"),
    logoMediaId: str(data, "branding.logoMediaId"),
    seoTitle: str(data, "seo.defaultTitle"),
    seoDescription: str(data, "seo.defaultDescription"),
    contactEmail: str(data, "contact.email"),
    contactPhone: str(data, "contact.phone"),
    socials: socials(data, "contact.socials"),
    indiaEnabled: bool(data, "payments.india.enabled"),
    upiId: str(data, "payments.india.upiId"),
    phonepeId: str(data, "payments.india.phonepeId"),
    phonepeInstructions: str(data, "payments.india.phonepeInstructions"),
    paytmId: str(data, "payments.india.paytmId"),
    paytmInstructions: str(data, "payments.india.paytmInstructions"),
    qrMediaId: str(data, "payments.india.qrMediaId"),
    intlEnabled: bool(data, "payments.international.enabled"),
    paypalLink: str(data, "payments.international.paypalLink"),
    paypalInstructions: str(data, "payments.international.paypalInstructions"),
    privateEmail: str(data, "private.enquiryNotificationEmail"),
  };
}

function SettingsFormFields({ initial }: { initial: Record<string, unknown> }) {
  const { saving, error, fieldErrors, clear, save } = useAdminSave();
  const [form, setForm] = useState<SettingsForm>(() => formFrom(initial));
  const [notice, setNotice] = useState<string | null>(null);

  const set = <K extends keyof SettingsForm>(key: K, value: SettingsForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    clear();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);
    const patch = {
      "branding.companyName": form.companyName.trim(),
      "branding.tagline": form.tagline.trim(),
      "branding.logoMediaId": form.logoMediaId.trim(),
      "seo.defaultTitle": form.seoTitle.trim(),
      "seo.defaultDescription": form.seoDescription.trim(),
      "contact.email": form.contactEmail.trim(),
      "contact.phone": form.contactPhone.trim(),
      "contact.socials": form.socials.filter((link) => link.label.trim() || link.url.trim()),
      "payments.india.enabled": form.indiaEnabled,
      "payments.india.upiId": form.upiId.trim(),
      "payments.india.phonepeId": form.phonepeId.trim(),
      "payments.india.phonepeInstructions": form.phonepeInstructions.trim(),
      "payments.india.paytmId": form.paytmId.trim(),
      "payments.india.paytmInstructions": form.paytmInstructions.trim(),
      "payments.india.qrMediaId": form.qrMediaId.trim(),
      "payments.international.enabled": form.intlEnabled,
      "payments.international.paypalLink": form.paypalLink.trim(),
      "payments.international.paypalInstructions": form.paypalInstructions.trim(),
      "private.enquiryNotificationEmail": form.privateEmail.trim(),
    };
    const saved = await save<Record<string, unknown>>("/admin/settings", "PATCH", patch);
    if (!saved) return;
    setForm(formFrom(saved));
    setNotice("Settings saved.");
  };

  return (
    <form className="admin-form" onSubmit={submit} noValidate>
      {error ? <ErrorNotice message={error} /> : null}
      {notice ? (
        <div className="notice notice-success" role="status">
          {notice}
        </div>
      ) : null}

      <section className="form-section" aria-labelledby="settings-branding-title">
        <div className="form-section-head">
          <h2 id="settings-branding-title">Branding &amp; SEO</h2>
          <p>These values feed the wordmark, page titles and default metadata.</p>
        </div>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="settings-company-name">
              Company name <span className="required-mark">*</span>
            </label>
            <input
              id="settings-company-name"
              className="input"
              value={form.companyName}
              onChange={(event) => set("companyName", event.target.value)}
              maxLength={120}
              required
            />
            <p className="field-hint">
              Placeholder [COMPANY_NAME] is shown publicly until you enter the real name.
            </p>
            <FieldError message={fieldErrors["branding.companyName"]} />
          </div>
          <div className="form-field">
            <label htmlFor="settings-tagline">
              Tagline <span className="optional-mark">optional</span>
            </label>
            <input
              id="settings-tagline"
              className="input"
              value={form.tagline}
              onChange={(event) => set("tagline", event.target.value)}
              maxLength={240}
            />
            <FieldError message={fieldErrors["branding.tagline"]} />
          </div>
          <div className="form-field">
            <MediaField
              idPrefix="settings-logo"
              label="Logo (optional)"
              mediaId={form.logoMediaId}
              onChange={(id) => set("logoMediaId", id)}
              helpText="Pick an uploaded image. If none is set, the text wordmark is used."
            />
            <FieldError message={fieldErrors["branding.logoMediaId"]} />
          </div>
          <div className="form-field">
            <label htmlFor="settings-seo-title">Default SEO title</label>
            <input
              id="settings-seo-title"
              className="input"
              value={form.seoTitle}
              onChange={(event) => set("seoTitle", event.target.value)}
              maxLength={160}
            />
            <FieldError message={fieldErrors["seo.defaultTitle"]} />
          </div>
          <div className="form-field form-field-full">
            <label htmlFor="settings-seo-description">Default SEO description</label>
            <textarea
              id="settings-seo-description"
              className="textarea textarea-sm"
              value={form.seoDescription}
              onChange={(event) => set("seoDescription", event.target.value)}
              maxLength={320}
            />
            <FieldError message={fieldErrors["seo.defaultDescription"]} />
          </div>
        </div>
      </section>

      <section className="form-section" aria-labelledby="settings-contact-title">
        <div className="form-section-head">
          <h2 id="settings-contact-title">Contact details</h2>
          <p>
            Shown on the public contact page and footer. Blank fields are simply omitted — never add
            details the company has not approved.
          </p>
        </div>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="settings-contact-email">Public email</label>
            <input
              id="settings-contact-email"
              className="input"
              type="email"
              value={form.contactEmail}
              onChange={(event) => set("contactEmail", event.target.value)}
              maxLength={254}
            />
            <FieldError message={fieldErrors["contact.email"]} />
          </div>
          <div className="form-field">
            <label htmlFor="settings-contact-phone">Public phone</label>
            <input
              id="settings-contact-phone"
              className="input"
              value={form.contactPhone}
              onChange={(event) => set("contactPhone", event.target.value)}
              maxLength={40}
            />
            <FieldError message={fieldErrors["contact.phone"]} />
          </div>
          <div className="form-field form-field-full">
            <SocialsEditor values={form.socials} onChange={(values) => set("socials", values)} />
            <FieldError message={fieldErrors["contact.socials"]} />
          </div>
        </div>
      </section>

      <section className="form-section" aria-labelledby="settings-india-title">
        <div className="form-section-head">
          <h2 id="settings-india-title">Payment instructions — India</h2>
          <p>
            The site never processes payments. These are display-only instructions shown on the
            contact page after an enquiry. Leave blank to hide; fields with no value are hidden even
            if enabled.
          </p>
        </div>
        <div className="checkbox-field">
          <input
            id="settings-india-enabled"
            type="checkbox"
            checked={form.indiaEnabled}
            onChange={(event) => set("indiaEnabled", event.target.checked)}
          />
          <label htmlFor="settings-india-enabled">
            Show India payment instructions on the contact page when at least one method is filled
            in.
          </label>
        </div>
        <FieldError message={fieldErrors["payments.india.enabled"]} />
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="settings-upi-id">UPI ID</label>
            <input
              id="settings-upi-id"
              className="input"
              value={form.upiId}
              onChange={(event) => set("upiId", event.target.value)}
              maxLength={120}
              autoComplete="off"
            />
            <FieldError message={fieldErrors["payments.india.upiId"]} />
          </div>
          <div className="form-field">
            <label htmlFor="settings-phonepe-id">PhonePe ID</label>
            <input
              id="settings-phonepe-id"
              className="input"
              value={form.phonepeId}
              onChange={(event) => set("phonepeId", event.target.value)}
              maxLength={120}
              autoComplete="off"
            />
            <FieldError message={fieldErrors["payments.india.phonepeId"]} />
          </div>
          <div className="form-field form-field-full">
            <label htmlFor="settings-phonepe-instructions">PhonePe instructions</label>
            <textarea
              id="settings-phonepe-instructions"
              className="textarea textarea-sm"
              value={form.phonepeInstructions}
              onChange={(event) => set("phonepeInstructions", event.target.value)}
              maxLength={600}
            />
            <FieldError message={fieldErrors["payments.india.phonepeInstructions"]} />
          </div>
          <div className="form-field">
            <label htmlFor="settings-paytm-id">Paytm ID</label>
            <input
              id="settings-paytm-id"
              className="input"
              value={form.paytmId}
              onChange={(event) => set("paytmId", event.target.value)}
              maxLength={120}
              autoComplete="off"
            />
            <FieldError message={fieldErrors["payments.india.paytmId"]} />
          </div>
          <div className="form-field form-field-full">
            <label htmlFor="settings-paytm-instructions">Paytm instructions</label>
            <textarea
              id="settings-paytm-instructions"
              className="textarea textarea-sm"
              value={form.paytmInstructions}
              onChange={(event) => set("paytmInstructions", event.target.value)}
              maxLength={600}
            />
            <FieldError message={fieldErrors["payments.india.paytmInstructions"]} />
          </div>
          <div className="form-field">
            <MediaField
              idPrefix="settings-qr"
              label="Payment QR image (optional)"
              mediaId={form.qrMediaId}
              onChange={(id) => set("qrMediaId", id)}
              helpText="Only upload a real payment QR provided by the owner."
            />
            <FieldError message={fieldErrors["payments.india.qrMediaId"]} />
          </div>
        </div>
      </section>

      <section className="form-section" aria-labelledby="settings-intl-title">
        <div className="form-section-head">
          <h2 id="settings-intl-title">Payment instructions — International</h2>
          <p>PayPal link and instructions. Displayed only when enabled and a link is present.</p>
        </div>
        <div className="checkbox-field">
          <input
            id="settings-intl-enabled"
            type="checkbox"
            checked={form.intlEnabled}
            onChange={(event) => set("intlEnabled", event.target.checked)}
          />
          <label htmlFor="settings-intl-enabled">
            Show international payment instructions when a PayPal link is filled in.
          </label>
        </div>
        <FieldError message={fieldErrors["payments.international.enabled"]} />
        <div className="form-grid">
          <div className="form-field form-field-full">
            <label htmlFor="settings-paypal-link">PayPal link</label>
            <input
              id="settings-paypal-link"
              className="input"
              type="url"
              value={form.paypalLink}
              onChange={(event) => set("paypalLink", event.target.value)}
              maxLength={2048}
              placeholder="https://…"
              autoComplete="off"
            />
            <FieldError message={fieldErrors["payments.international.paypalLink"]} />
          </div>
          <div className="form-field form-field-full">
            <label htmlFor="settings-paypal-instructions">PayPal instructions</label>
            <textarea
              id="settings-paypal-instructions"
              className="textarea textarea-sm"
              value={form.paypalInstructions}
              onChange={(event) => set("paypalInstructions", event.target.value)}
              maxLength={600}
            />
            <FieldError message={fieldErrors["payments.international.paypalInstructions"]} />
          </div>
        </div>
      </section>

      <section className="form-section" aria-labelledby="settings-private-title">
        <div className="form-section-head">
          <h2 id="settings-private-title">Private notification settings</h2>
          <p>Never shown publicly. Used only for owner-side enquiry notifications.</p>
        </div>
        <div className="form-grid">
          <div className="form-field form-field-full">
            <label htmlFor="settings-private-email">Enquiry notification email</label>
            <input
              id="settings-private-email"
              className="input"
              type="email"
              value={form.privateEmail}
              onChange={(event) => set("privateEmail", event.target.value)}
              maxLength={254}
              autoComplete="off"
            />
            <p className="field-hint">
              Receives new-enquiry notifications when email delivery is configured. Falls back to
              the server-side ADMIN_NOTIFICATION_EMAIL secret when blank. This address is never
              exposed by the public API.
            </p>
            <FieldError message={fieldErrors["private.enquiryNotificationEmail"]} />
          </div>
          <div className="form-field form-field-full">
            <div className="notice notice-info">
              Email delivery is configured with server secrets (RESEND_API_KEY, EMAIL_FROM), and
              spam protection with TURNSTILE_SECRET_KEY. They cannot be set from this page. When
              Resend is not configured, the enquiry is still saved and notifications are recorded as
              “not configured” in its activity log — nothing is claimed as sent.
            </div>
          </div>
        </div>
      </section>

      <div className="editor-actions">
        <div className="admin-inline-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving…" : "Save settings"}
          </button>
        </div>
        <span className="small muted">
          Changes apply to public pages on their next refresh (about a minute).
        </span>
      </div>
    </form>
  );
}

export default function AdminSettingsPage() {
  const { data, loading, error, reload } = useAdminQuery<Record<string, unknown>>(
    "/admin/settings",
  );

  return (
    <>
      <PageHead
        title="Settings"
        description="Branding, contact details, payment instructions and private notification preferences. Real values come only from the owner."
      />
      {loading && !data ? <LoadingState label="Loading settings…" /> : null}
      {error ? <ErrorNotice message={error} onRetry={reload} /> : null}
      {data ? <SettingsFormFields initial={data} /> : null}
    </>
  );
}
