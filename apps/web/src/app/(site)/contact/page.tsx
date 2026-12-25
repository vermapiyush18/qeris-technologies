import type { Metadata } from "next";
import Link from "next/link";
import type { PublicSettings } from "@company/shared";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { loadServices, loadSettings } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";
import { resolveMediaUrl } from "@/lib/format";

interface PageProps {
  searchParams: Promise<{ service?: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Contact",
    description:
      "Start a project enquiry with QERIS Technologies. Tell us what you want to build, the constraints you are working within and how to reach you. Eight fields, no account required.",
    path: "/contact",
  });
}

function PaymentInstructions({ settings }: { settings: PublicSettings }) {
  const india = settings.payments.india;
  const international = settings.payments.international;
  const indiaMethods = india
    ? [
        india.upiId ? { label: "UPI ID", value: india.upiId, instructions: "" } : null,
        india.phonepeId
          ? { label: "PhonePe", value: india.phonepeId, instructions: india.phonepeInstructions }
          : null,
        india.paytmId
          ? { label: "Paytm", value: india.paytmId, instructions: india.paytmInstructions }
          : null,
      ].filter(Boolean as unknown as <T>(value: T | null) => value is T)
    : [];
  const hasIndia = Boolean(india?.enabled && (indiaMethods.length > 0 || india.qrUrl));
  const hasInternational = Boolean(
    international?.enabled && (international.paypalLink || international.paypalInstructions),
  );
  if (!hasIndia && !hasInternational) return null;

  return (
    <div className="payment-box" id="payments">
      <h2>Direct payment details</h2>
      <p className="small muted">
        These are direct payment instructions, not an online checkout. Confirm the
        amount and reference in writing before sending any payment.
      </p>
      {hasIndia && india ? (
        <div className="stack stack-sm">
          <h3>India</h3>
          {indiaMethods.map((method) => (
            <div className="payment-method" key={method!.label}>
              <strong>{method!.label}</strong>
              <code>{method!.value}</code>
              {method!.instructions ? <span className="small muted">{method!.instructions}</span> : null}
            </div>
          ))}
          {india.qrUrl ? (
            <img
              className="payment-qr"
              src={resolveMediaUrl(india.qrUrl) ?? undefined}
              alt="Payment QR code"
              width={144}
              height={144}
            />
          ) : null}
        </div>
      ) : null}
      {hasInternational && international ? (
        <div className="stack stack-sm">
          <h3>International</h3>
          {international.paypalLink ? (
            <div className="payment-method">
              <strong>PayPal</strong>
              <a href={international.paypalLink} target="_blank" rel="noopener noreferrer" className="text-link">
                Open PayPal payment page
              </a>
            </div>
          ) : null}
          {international.paypalInstructions ? (
            <p className="small muted">{international.paypalInstructions}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default async function ContactPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const [services, settings] = await Promise.all([loadServices(), loadSettings()]);
  const initialServiceId = params.service?.trim() || "";
  const contact = settings.contact;
  const hasContact = Boolean(contact.email || contact.phone || contact.socials.length > 0);

  return (
    <>
      <div className="container">
        <div className="page-header" data-page="contact">
          <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Contact", path: "/contact" }]} />
          <div className="page-header-copy">
            <span className="instrument-label">Project enquiry · Eight fields</span>
            <h1 className="display page-title">Contact</h1>
            <p className="page-lede">
              Tell us what you want to build, the constraints you are working within
              and how to reach you. The enquiry takes eight fields, needs no account,
              and replies come by email.
            </p>
          </div>
          <ul className="page-facts" aria-label="Contact overview">
            <li>Eight-field enquiry</li>
            <li>No account required</li>
            <li>Replies by email</li>
          </ul>
        </div>
        <div className="contact-layout">
          <section className="enquiry-section" aria-labelledby="enquiry-form-title">
            <div className="enquiry-section-head">
              <span className="instrument-label">Start here · Eight fields</span>
              <h2 className="section-title-sm" id="enquiry-form-title">
                Project enquiry
              </h2>
            </div>
            <EnquiryForm
              services={services.map((service) => ({ id: service.id, name: service.name }))}
              initialServiceId={initialServiceId}
            />
          </section>
          <aside className="contact-aside" aria-label="What happens next and payment details">
            <div className="aside-block">
              <h2>What happens next</h2>
              <ol>
                <li>Your enquiry is recorded privately with a reference code.</li>
                <li>We review the brief, the budget band and any reference links you share.</li>
                <li>You receive a reply by email with questions, a suggested scope, or an honest decline if it is not a fit.</li>
              </ol>
              <p className="small muted">
                If email confirmation is enabled, it is sent to the address you provide;
                the confirmation screen tells you whether it was sent.
              </p>
            </div>
            {hasContact ? (
              <div className="aside-block">
                <h2>Direct contact</h2>
                <ul>
                  {contact.email ? (
                    <li>
                      <a href={`mailto:${contact.email}`} className="text-link">
                        {contact.email}
                      </a>
                    </li>
                  ) : null}
                  {contact.phone ? <li>{contact.phone}</li> : null}
                  {contact.socials.map((social) => (
                    <li key={`${social.label}-${social.url}`}>
                      <a
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-link"
                      >
                        {social.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <PaymentInstructions settings={settings} />
            <div className="aside-block">
              <h2>Privacy</h2>
              <p className="small muted">
                Enquiry details are visible only to the site owner. Read the{" "}
                <Link href="/privacy" className="text-link">Privacy Policy</Link> for what
                is stored and why.
              </p>
            </div>
          </aside>
        </div>
      </div>
      <div className="container section-tight">
        <p className="small muted contact-footnote">
          Not sure which capability fits?{" "}
          <Link href="/services" className="text-link">
            Browse the ten services
          </Link>
          . Each dossier includes common questions that may help before you send an enquiry.
        </p>
      </div>
    </>
  );
}
