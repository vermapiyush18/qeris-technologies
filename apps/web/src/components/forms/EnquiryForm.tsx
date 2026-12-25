"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  BUDGET_BANDS,
  MAX_REFERENCE_LINKS,
  enquiryCreateSchema,
  type EnquiryCreateResult,
} from "@company/shared";
import { apiFetch, ApiError, getErrorMessage, getFieldErrors } from "@/lib/api";
import { PUBLIC_API_URL, TURNSTILE_SITE_KEY } from "@/lib/config";

export interface EnquiryServiceOption {
  id: string;
  name: string;
}

interface EnquiryFormProps {
  services: EnquiryServiceOption[];
  initialServiceId?: string;
  apiBaseUrl?: string;
  turnstileSiteKey?: string;
}

interface FormValues {
  fullName: string;
  email: string;
  country: string;
  serviceId: string;
  projectDescription: string;
  budgetRange: string;
  referenceLinks: string;
  privacyConsent: boolean;
}

type FieldName = keyof FormValues;

const FIELD_ORDER: FieldName[] = [
  "fullName",
  "email",
  "country",
  "serviceId",
  "projectDescription",
  "budgetRange",
  "referenceLinks",
  "privacyConsent",
];

const FIELD_LABELS: Record<FieldName, string> = {
  fullName: "Full name",
  email: "Email",
  country: "Country",
  serviceId: "Required service",
  projectDescription: "Project description",
  budgetRange: "Estimated budget",
  referenceLinks: "Reference links",
  privacyConsent: "Privacy consent",
};

/** Mirrors enquiryCreateSchema in @company/shared so client and server agree. */
export function validateEnquiryValues(values: FormValues): Partial<Record<FieldName, string>> {
  const errors: Partial<Record<FieldName, string>> = {};
  if (values.fullName.trim().length < 2) errors.fullName = "Enter your full name.";
  else if (values.fullName.trim().length > 120) errors.fullName = "Use at most 120 characters.";
  if (!values.email.trim()) errors.email = "Enter your email address.";
  else if (!enquiryCreateSchema.shape.email.safeParse(values.email.trim()).success) {
    errors.email = "Enter a valid email address.";
  }
  if (values.country.trim().length < 2) errors.country = "Enter your country.";
  else if (values.country.trim().length > 100) errors.country = "Use at most 100 characters.";
  if (!values.serviceId) errors.serviceId = "Choose a required service.";
  const description = values.projectDescription.trim();
  if (description.length < 20) {
    errors.projectDescription = "Describe your project in at least 20 characters.";
  } else if (description.length > 5000) {
    errors.projectDescription = "Keep the description under 5000 characters.";
  }
  if (!BUDGET_BANDS.some((band) => band.value === values.budgetRange)) {
    errors.budgetRange = "Choose an estimated budget band.";
  }
  if (
    !enquiryCreateSchema.shape.referenceLinks.safeParse(values.referenceLinks).success
  ) {
    if (values.referenceLinks.length > 2000) {
      errors.referenceLinks = "Keep reference links under 2000 characters.";
    } else {
      const links = values.referenceLinks
        .split(/[\n,]+/)
        .map((part) => part.trim())
        .filter(Boolean);
      if (links.length > MAX_REFERENCE_LINKS) {
        errors.referenceLinks = `Add at most ${MAX_REFERENCE_LINKS} links.`;
      } else {
        for (const link of links) {
          if (link.length > 2048) {
            errors.referenceLinks = "A link is too long.";
          } else if (!enquiryCreateSchema.shape.referenceLinks.safeParse(link).success) {
            errors.referenceLinks = "Enter valid http:// or https:// URLs, one per line.";
          } else {
            continue;
          }
          break;
        }
      }
    }
  }
  if (!values.privacyConsent) {
    errors.privacyConsent = "Privacy consent is required to send the enquiry.";
  }
  return errors;
}

function createSubmissionKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
      theme?: "auto" | "light" | "dark";
    },
  ) => string;
  remove?: (widgetId: string) => void;
  reset?: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

function TurnstileWidget({
  siteKey,
  onToken,
}: {
  siteKey: string;
  onToken: (token: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!siteKey) return;
    let cancelled = false;
    let widgetId: string | null = null;

    const render = () => {
      if (cancelled || !containerRef.current || !window.turnstile || widgetId) return;
      widgetId = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        callback: (token) => onToken(token),
        "expired-callback": () => onToken(""),
        "error-callback": () => onToken(""),
        theme: "auto",
      });
    };

    if (window.turnstile) {
      render();
    } else {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[data-turnstile="true"]',
      );
      if (existing) {
        existing.addEventListener("load", render);
        existing.addEventListener("error", render);
      } else {
        const script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.dataset.turnstile = "true";
        script.addEventListener("load", render);
        script.addEventListener("error", render);
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      if (widgetId && window.turnstile?.remove) {
        try {
          window.turnstile.remove(widgetId);
        } catch {
          // Widget may already be gone after navigation.
        }
      }
    };
  }, [siteKey, onToken]);

  return <div ref={containerRef} className="turnstile-slot" aria-label="Spam protection check" />;
}

function notificationMessage(result: EnquiryCreateResult, email: string): string {
  const base = result.duplicate
    ? "This enquiry was already received."
    : "Your enquiry was received and stored.";
  if (result.notifications.client === "sent") {
    return `${base} A confirmation email was sent to ${email}.`;
  }
  if (result.notifications.client === "failed") {
    return `${base} Email delivery failed; the owner can retry from the admin dashboard.`;
  }
  if (result.notifications.client === "not_configured") {
    return `${base} Email confirmation is not configured on this site, so no confirmation email was sent.`;
  }
  return base;
}

export function EnquiryForm({
  services,
  initialServiceId = "",
  apiBaseUrl = PUBLIC_API_URL,
  turnstileSiteKey = TURNSTILE_SITE_KEY,
}: EnquiryFormProps) {
  const validInitial = services.some((service) => service.id === initialServiceId)
    ? initialServiceId
    : "";
  const [values, setValues] = useState<FormValues>({
    fullName: "",
    email: "",
    country: "",
    serviceId: validInitial,
    projectDescription: "",
    budgetRange: "",
    referenceLinks: "",
    privacyConsent: false,
  });
  const [honeypot, setHoneypot] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ data: EnquiryCreateResult; email: string } | null>(null);
  const submissionKeyRef = useRef(createSubmissionKey());
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const errorSummaryRef = useRef<HTMLDivElement | null>(null);
  const fieldRefs = useRef<Partial<Record<FieldName, HTMLElement | null>>>({});

  const errorEntries = useMemo(
    () => FIELD_ORDER.filter((name) => errors[name]).map((name) => [name, errors[name]!] as const),
    [errors],
  );

  const update = <K extends FieldName>(name: K, value: FormValues[K]) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  };

  const focusFirstError = (fieldErrors: Partial<Record<FieldName, string>>) => {
    const first = FIELD_ORDER.find((name) => fieldErrors[name]);
    window.requestAnimationFrame(() => {
      if (first) fieldRefs.current[first]?.focus();
      else errorSummaryRef.current?.focus();
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);
    const validation = validateEnquiryValues(values);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      focusFirstError(validation);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const body: Record<string, unknown> = {
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        country: values.country.trim(),
        serviceId: values.serviceId,
        projectDescription: values.projectDescription.trim(),
        budgetRange: values.budgetRange,
        referenceLinks: values.referenceLinks,
        privacyConsent: values.privacyConsent,
        submissionKey: submissionKeyRef.current,
        website: honeypot,
        formStartedAt: startedAt,
      };
      if (turnstileToken) body.turnstileToken = turnstileToken;
      const envelope = await apiFetch<EnquiryCreateResult>(apiBaseUrl, "/enquiries", {
        method: "POST",
        body,
        idempotencyKey: submissionKeyRef.current,
      });
      setResult({ data: envelope.data, email: values.email.trim() });
      setValues({
        fullName: "",
        email: "",
        country: "",
        serviceId: validInitial,
        projectDescription: "",
        budgetRange: "",
        referenceLinks: "",
        privacyConsent: false,
      });
      setHoneypot("");
      setTurnstileToken("");
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      const mapped: Partial<Record<FieldName, string>> = {};
      for (const key of FIELD_ORDER) {
        if (typeof fieldErrors[key] === "string") mapped[key] = fieldErrors[key]!;
      }
      if (Object.keys(mapped).length > 0) setErrors(mapped);
      if (error instanceof ApiError && error.code === "SPAM_SUSPECTED") {
        setFormError(
          "The form was submitted too quickly. Wait a moment, review your details and try again.",
        );
      } else if (error instanceof ApiError && error.code === "DUPLICATE_ENQUIRY") {
        setFormError(
          "A similar enquiry was sent in the last few minutes. Wait a moment before sending it again.",
        );
      } else {
        setFormError(getErrorMessage(error, "The enquiry could not be sent. Try again."));
      }
      window.requestAnimationFrame(() => errorSummaryRef.current?.focus());
    } finally {
      setSubmitting(false);
    }
  };

  const resetForAnother = () => {
    setResult(null);
    setFormError(null);
    setErrors({});
    submissionKeyRef.current = createSubmissionKey();
    setStartedAt(Date.now());
    setTurnstileToken("");
    setHoneypot("");
  };

  if (result) {
    return (
      <div className="success-panel" role="status" aria-live="polite">
        <h2>Enquiry received</h2>
        <p>
          Reference <code className="success-ref">{result.data.referenceCode}</code>
        </p>
        <p className="body-copy">{notificationMessage(result.data, result.email)}</p>
        <p className="body-copy">
          We reply to the email address you provided. Keep the reference code for
          any follow-up. You can send another enquiry below.
        </p>
        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={resetForAnother}>
            Send another enquiry
          </button>
          <Link href="/services" className="btn btn-ghost">
            Browse services
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form className="form-grid" onSubmit={handleSubmit} noValidate aria-label="Project enquiry">
      <div
        ref={errorSummaryRef}
        tabIndex={-1}
        className={formError || errorEntries.length > 0 ? "form-error-summary form-field-full" : "sr-only"}
        role={formError || errorEntries.length > 0 ? "alert" : undefined}
        aria-live="assertive"
      >
        {formError ? <p>{formError}</p> : null}
        {errorEntries.length > 0 ? (
          <>
            <p>Fix the following fields before sending:</p>
            <ul>
              {errorEntries.map(([name, message]) => (
                <li key={name}>
                  <a href={`#field-${name}`}>
                    {FIELD_LABELS[name]}: {message}
                  </a>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>

      <div className="form-field">
        <label htmlFor="field-fullName">
          Full name <span className="required-mark" aria-hidden="true">*</span>
        </label>
        <input
          id="field-fullName"
          name="fullName"
          className="input"
          autoComplete="name"
          maxLength={120}
          required
          aria-required="true"
          aria-invalid={Boolean(errors.fullName)}
          aria-describedby={errors.fullName ? "error-fullName" : undefined}
          value={values.fullName}
          onChange={(event) => update("fullName", event.target.value)}
          ref={(node) => {
            fieldRefs.current.fullName = node;
          }}
        />
        {errors.fullName ? (
          <p className="field-error" id="error-fullName">
            {errors.fullName}
          </p>
        ) : null}
      </div>

      <div className="form-field">
        <label htmlFor="field-email">
          Email <span className="required-mark" aria-hidden="true">*</span>
        </label>
        <input
          id="field-email"
          name="email"
          type="email"
          className="input"
          autoComplete="email"
          maxLength={254}
          required
          aria-required="true"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "error-email" : undefined}
          value={values.email}
          onChange={(event) => update("email", event.target.value)}
          ref={(node) => {
            fieldRefs.current.email = node;
          }}
        />
        {errors.email ? (
          <p className="field-error" id="error-email">
            {errors.email}
          </p>
        ) : null}
      </div>

      <div className="form-field">
        <label htmlFor="field-country">
          Country <span className="required-mark" aria-hidden="true">*</span>
        </label>
        <input
          id="field-country"
          name="country"
          className="input"
          autoComplete="country-name"
          maxLength={100}
          required
          aria-required="true"
          aria-invalid={Boolean(errors.country)}
          aria-describedby={errors.country ? "error-country" : undefined}
          value={values.country}
          onChange={(event) => update("country", event.target.value)}
          ref={(node) => {
            fieldRefs.current.country = node;
          }}
        />
        {errors.country ? (
          <p className="field-error" id="error-country">
            {errors.country}
          </p>
        ) : null}
      </div>

      <div className="form-field">
        <label htmlFor="field-serviceId">
          Required service <span className="required-mark" aria-hidden="true">*</span>
        </label>
        <select
          id="field-serviceId"
          name="serviceId"
          className="select"
          required
          aria-required="true"
          aria-invalid={Boolean(errors.serviceId)}
          aria-describedby={errors.serviceId ? "error-serviceId" : undefined}
          value={values.serviceId}
          onChange={(event) => update("serviceId", event.target.value)}
          ref={(node) => {
            fieldRefs.current.serviceId = node;
          }}
        >
          <option value="">Choose a service</option>
          {services.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name}
            </option>
          ))}
        </select>
        {errors.serviceId ? (
          <p className="field-error" id="error-serviceId">
            {errors.serviceId}
          </p>
        ) : null}
      </div>

      <div className="form-field form-field-full">
        <label htmlFor="field-projectDescription">
          Project description <span className="required-mark" aria-hidden="true">*</span>
        </label>
        <textarea
          id="field-projectDescription"
          name="projectDescription"
          className="textarea"
          maxLength={5000}
          required
          aria-required="true"
          aria-invalid={Boolean(errors.projectDescription)}
          aria-describedby={
            errors.projectDescription ? "hint-projectDescription error-projectDescription" : "hint-projectDescription"
          }
          value={values.projectDescription}
          onChange={(event) => update("projectDescription", event.target.value)}
          ref={(node) => {
            fieldRefs.current.projectDescription = node;
          }}
        />
        <p className="field-hint" id="hint-projectDescription">
          What needs to work, who uses it, any deadline or existing system. At least 20
          characters.
        </p>
        {errors.projectDescription ? (
          <p className="field-error" id="error-projectDescription">
            {errors.projectDescription}
          </p>
        ) : null}
      </div>

      <div className="form-field">
        <label htmlFor="field-budgetRange">
          Estimated budget <span className="required-mark" aria-hidden="true">*</span>
        </label>
        <select
          id="field-budgetRange"
          name="budgetRange"
          className="select"
          required
          aria-required="true"
          aria-invalid={Boolean(errors.budgetRange)}
          aria-describedby={errors.budgetRange ? "error-budgetRange" : undefined}
          value={values.budgetRange}
          onChange={(event) => update("budgetRange", event.target.value)}
          ref={(node) => {
            fieldRefs.current.budgetRange = node;
          }}
        >
          <option value="">Choose a budget band</option>
          {BUDGET_BANDS.map((band) => (
            <option key={band.value} value={band.value}>
              {band.label}
            </option>
          ))}
        </select>
        {errors.budgetRange ? (
          <p className="field-error" id="error-budgetRange">
            {errors.budgetRange}
          </p>
        ) : null}
      </div>

      <div className="form-field">
        <label htmlFor="field-referenceLinks">
          Reference links <span className="optional-mark">(optional)</span>
        </label>
        <textarea
          id="field-referenceLinks"
          name="referenceLinks"
          className="textarea textarea-sm"
          maxLength={2000}
          aria-invalid={Boolean(errors.referenceLinks)}
          aria-describedby={
            errors.referenceLinks ? "hint-referenceLinks error-referenceLinks" : "hint-referenceLinks"
          }
          value={values.referenceLinks}
          onChange={(event) => update("referenceLinks", event.target.value)}
          ref={(node) => {
            fieldRefs.current.referenceLinks = node;
          }}
        />
        <p className="field-hint" id="hint-referenceLinks">
          One http:// or https:// URL per line, up to five. Leave blank if none.
        </p>
        {errors.referenceLinks ? (
          <p className="field-error" id="error-referenceLinks">
            {errors.referenceLinks}
          </p>
        ) : null}
      </div>

      <div className="form-field form-field-full">
        <div className="checkbox-field">
          <input
            id="field-privacyConsent"
            name="privacyConsent"
            type="checkbox"
            checked={values.privacyConsent}
            aria-required="true"
            aria-invalid={Boolean(errors.privacyConsent)}
            aria-describedby={errors.privacyConsent ? "error-privacyConsent" : undefined}
            onChange={(event) => update("privacyConsent", event.target.checked)}
            ref={(node) => {
              fieldRefs.current.privacyConsent = node;
            }}
          />
          <label htmlFor="field-privacyConsent">
            Privacy consent: I consent to the processing of this enquiry as described in the{" "}
            <Link href="/privacy">Privacy Policy</Link>.{" "}
            <span className="required-mark" aria-hidden="true">*</span>
          </label>
        </div>
        {errors.privacyConsent ? (
          <p className="field-error" id="error-privacyConsent">
            {errors.privacyConsent}
          </p>
        ) : null}
      </div>

      <div className="honeypot" aria-hidden="true">
        <label htmlFor="field-website">Website</label>
        <input
          id="field-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(event) => setHoneypot(event.target.value)}
        />
      </div>

      {turnstileSiteKey ? (
        <div className="form-field form-field-full">
          <TurnstileWidget siteKey={turnstileSiteKey} onToken={setTurnstileToken} />
        </div>
      ) : null}

      <div className="form-actions form-field-full">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Sending enquiry…" : "Send enquiry"}
        </button>
        <p className="field-hint">No account is needed. Fields marked * are required.</p>
      </div>
    </form>
  );
}
