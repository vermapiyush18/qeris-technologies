import type { Env } from "../env.js";

export type EmailDeliveryStatus = "sent" | "failed" | "not_configured";

export interface EmailResult {
  status: EmailDeliveryStatus;
  providerId?: string;
  errorClass?: string;
}

interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function sendEmail(env: Env, input: SendEmailInput): Promise<EmailResult> {
  const apiKey = (env.RESEND_API_KEY ?? "").trim();
  const from = (env.EMAIL_FROM ?? "").trim();
  if (!apiKey || !from) return { status: "not_configured" };
  if (!input.to.trim()) return { status: "failed", errorClass: "missing_recipient" };

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        text: input.text,
        html: input.html,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      return { status: "failed", errorClass: `http_${response.status}` };
    }
    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      return { status: "failed", errorClass: "invalid_response" };
    }
    const id = (payload as { id?: unknown } | null)?.id;
    if (typeof id !== "string" || id.trim().length === 0) {
      return { status: "failed", errorClass: "invalid_response" };
    }
    return { status: "sent", providerId: id };
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    return { status: "failed", errorClass: name === "TimeoutError" || name === "AbortError" ? "timeout" : "network_error" };
  }
}

export interface EnquiryEmailContent {
  referenceCode: string;
  fullName: string;
  email: string;
  country: string;
  serviceName: string;
  budgetRange: string;
  projectDescription: string;
  referenceLinks: string[];
  adminUrl: string;
}

export function adminEnquiryEmail(content: EnquiryEmailContent): { subject: string; text: string; html: string } {
  const subject = `New enquiry ${content.referenceCode}: ${content.serviceName}`;
  const lines = [
    `Reference: ${content.referenceCode}`,
    `Name: ${content.fullName}`,
    `Email: ${content.email}`,
    `Country: ${content.country}`,
    `Service: ${content.serviceName}`,
    `Budget: ${content.budgetRange}`,
    "",
    "Project description:",
    content.projectDescription,
    "",
    content.referenceLinks.length ? `Reference links:\n${content.referenceLinks.join("\n")}` : "Reference links: none",
    "",
    `Open in admin: ${content.adminUrl}`,
  ];
  const text = lines.join("\n");
  const html = `<p>New enquiry <strong>${escapeHtml(content.referenceCode)}</strong></p>
<p><strong>Name:</strong> ${escapeHtml(content.fullName)}<br>
<strong>Email:</strong> ${escapeHtml(content.email)}<br>
<strong>Country:</strong> ${escapeHtml(content.country)}<br>
<strong>Service:</strong> ${escapeHtml(content.serviceName)}<br>
<strong>Budget:</strong> ${escapeHtml(content.budgetRange)}</p>
<p><strong>Project description</strong><br>${escapeHtml(content.projectDescription).replaceAll("\n", "<br>")}</p>
<p><strong>Reference links</strong><br>${content.referenceLinks.length ? content.referenceLinks.map((link) => escapeHtml(link)).join("<br>") : "None"}</p>
<p><a href="${escapeHtml(content.adminUrl)}">Open in admin</a></p>`;
  return { subject, text, html };
}

export function clientEnquiryEmail(content: EnquiryEmailContent): { subject: string; text: string; html: string } {
  const subject = `Enquiry received: ${content.referenceCode}`;
  const text = [
    `Hello ${content.fullName},`,
    "",
    `Your enquiry was received and recorded with reference ${content.referenceCode}.`,
    `Service: ${content.serviceName}`,
    `Budget band: ${content.budgetRange}`,
    "",
    "We will review the details you sent and reply using this email address.",
    "",
    "This message confirms receipt only. It is not a quotation or acceptance of work.",
  ].join("\n");
  const html = `<p>Hello ${escapeHtml(content.fullName)},</p>
<p>Your enquiry was received and recorded with reference <strong>${escapeHtml(content.referenceCode)}</strong>.</p>
<p><strong>Service:</strong> ${escapeHtml(content.serviceName)}<br>
<strong>Budget band:</strong> ${escapeHtml(content.budgetRange)}</p>
<p>We will review the details you sent and reply using this email address.</p>
<p>This message confirms receipt only. It is not a quotation or acceptance of work.</p>`;
  return { subject, text, html };
}
