import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Privacy Policy",
    description: "How enquiries, accounts and site content data are handled.",
    path: "/privacy",
  });
}

const SECTIONS = [
  { id: "privacy-enquiries", label: "Enquiries" },
  { id: "privacy-accounts", label: "Accounts and sign-in" },
  { id: "privacy-cookies", label: "Cookies and local storage" },
  { id: "privacy-media", label: "Media and content" },
  { id: "privacy-payments", label: "Payments" },
  { id: "privacy-retention", label: "Retention and contact" },
] as const;

export default function PrivacyPage() {
  return (
    <div className="container legal-page">
      <div className="page-header" data-page="privacy">
        <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Privacy Policy", path: "/privacy" }]} />
        <div className="page-header-copy">
          <span className="instrument-label">Policy · Data handling</span>
          <h1 className="display page-title">Privacy Policy</h1>
          <p className="page-lede">
            This policy explains what this website and its enquiry service do with your
            information, and the choices available to you.
          </p>
        </div>
        <ul className="page-facts" aria-label="Policy overview">
          <li>No advertising cookies</li>
          <li>Owner-only enquiry access</li>
          <li>No online checkout</li>
        </ul>
      </div>
      <div className="legal-layout">
        <aside className="legal-toc" aria-label="On this page">
          <span className="instrument-label">Contents</span>
          <ol>
            {SECTIONS.map((section, index) => (
              <li key={section.id}>
                <a href={`#${section.id}`}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  {section.label}
                </a>
              </li>
            ))}
          </ol>
        </aside>
        <div className="prose legal-prose">
          <h2 id="privacy-enquiries">Enquiries</h2>
          <p>
            When you submit the contact form, the site stores the eight fields you enter:
            full name, email address, country, required service, project description,
            estimated budget band, optional reference links and the time you gave privacy
            consent. It also stores a one-way HMAC of your network address derived from a
            server-side salt for rate limiting, and a submission key used to prevent
            duplicate submissions. Your enquiry is visible only to the site owner in a
            private admin dashboard.
          </p>
          <p>
            Enquiry data is stored in a Cloudflare D1 database and may be processed by the
            hosting provider. When email delivery is enabled through Resend, the enquiry
            details are sent to the configured notification address and, when available,
            a confirmation is sent to the email address you provided. Delivery results
            (sent, failed, or not configured) are recorded with the enquiry. The form
            never claims an email was sent when delivery was not configured or failed.
          </p>
          <h2 id="privacy-accounts">Accounts and sign-in</h2>
          <p>
            Sign-in is optional and is not required to browse the site or send an
            enquiry. When sign-in is enabled, authentication is handled by Firebase
            Authentication. The site server verifies Firebase ID tokens and stores your
            account ID, email, role, status and the profile fields you choose to save
            (display name, short biography and country). New accounts always receive the
            normal user role; only the single owner account can access the admin
            dashboard.
          </p>
          <h2 id="privacy-cookies">Cookies and local storage</h2>
          <p>
            This site sets no advertising or analytics cookies and stores no theme
            preference. Firebase Authentication may store authentication state in browser
            storage when sign-in is enabled. Cloudflare Turnstile may run on the enquiry
            form when enabled to reduce spam.
          </p>
          <h2 id="privacy-media">Media and content</h2>
          <p>
            Uploaded images and PDFs are stored in private object storage (Cloudflare R2)
            and served through the site API. Published project pages, articles, team
            profiles and testimonials are public. Testimonials are published only when
            recorded consent is confirmed.
          </p>
          <h2 id="privacy-payments">Payments</h2>
          <p>
            This site has no checkout, payment gateway or card processing. If direct
            payment instructions (UPI, PhonePe, Paytm or PayPal) are published here, they
            are informational only. Any payment is made directly through the provider you
            choose, subject to that provider&apos;s own privacy policy.
          </p>
          <h2 id="privacy-retention">Retention and contact</h2>
          <p>
            Enquiries remain stored until the site owner removes them. To request access,
            correction or removal of an enquiry or account record, use the contact
            details published on this site or send a new enquiry referencing your
            original reference code.
          </p>
        </div>
      </div>
    </div>
  );
}
