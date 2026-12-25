import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Terms of Use",
    description: "Terms for using this website and its enquiry service.",
    path: "/terms",
  });
}

const SECTIONS = [
  { id: "terms-information", label: "Website information" },
  { id: "terms-enquiries", label: "Enquiries" },
  { id: "terms-payments", label: "Direct payment instructions" },
  { id: "terms-accounts", label: "Accounts" },
  { id: "terms-use", label: "Acceptable use" },
  { id: "terms-liability", label: "Content and liability" },
] as const;

export default function TermsPage() {
  return (
    <div className="container legal-page">
      <div className="page-header" data-page="terms">
        <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Terms of Use", path: "/terms" }]} />
        <div className="page-header-copy">
          <span className="instrument-label">Policy · Site terms</span>
          <h1 className="display page-title">Terms of Use</h1>
          <p className="page-lede">
            Plain terms for using this website. Project work is governed by a separate
            written agreement, not by this page.
          </p>
        </div>
        <ul className="page-facts" aria-label="Terms overview">
          <li>General information only</li>
          <li>Enquiries create no contract</li>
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
          <h2 id="terms-information">Website information</h2>
          <p>
            This website describes technology services and publishes project write-ups,
            articles, team profiles and testimonials. Content is provided for general
            information. It is not a guarantee of any particular result, price or
            timeline.
          </p>
          <h2 id="terms-enquiries">Enquiries</h2>
          <p>
            Sending an enquiry does not create a contract. It authorises QERIS
            Technologies to review the submitted details and reply to the email address
            you provide. The estimated budget bands are indicative ranges and do not
            constitute a quote.
          </p>
          <h2 id="terms-payments">Direct payment instructions</h2>
          <p>
            If payment details appear on this site, they are direct instructions published
            here. There is no online checkout and the site does not process payments.
            Always confirm the amount, reference and recipient in writing before
            transferring money. Use only the payment details published on this site or
            confirmed directly.
          </p>
          <h2 id="terms-accounts">Accounts</h2>
          <p>
            Where sign-in is enabled, you are responsible for keeping your credentials
            secure. Normal user accounts can manage their own profile only. The admin
            dashboard is restricted to the site owner.
          </p>
          <h2 id="terms-use">Acceptable use</h2>
          <p>
            Do not submit unlawful, misleading or abusive content, attempt to access
            private admin data, disrupt the service, or automate submissions. The site
            applies rate limiting, timing checks and optional Turnstile verification to
            protect the enquiry form.
          </p>
          <h2 id="terms-liability">Content and liability</h2>
          <p>
            Content on this site may be edited or removed at any time. Third-party links
            are provided for reference and are governed by their own terms. To the extent
            permitted by applicable law, QERIS Technologies is not liable for decisions
            made solely from information on this website.
          </p>
        </div>
      </div>
    </div>
  );
}
