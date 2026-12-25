import Link from "next/link";
import { SITE_NAV, type PublicSettings } from "@company/shared";
import { BrandLockup, BrandMark, displayBrandName } from "@/components/site/BrandMark";

export function SiteFooter({ settings }: { settings: PublicSettings }) {
  const year = new Date().getUTCFullYear();
  const { companyName, tagline } = settings.branding;
  const brand = displayBrandName(companyName);
  const { email, phone, socials } = settings.contact;
  const hasContact = Boolean(email || phone || socials.length > 0);

  return (
    <footer className="site-footer">
      <div className="footer-glow" aria-hidden="true" />
      <div className="container footer-inner">
        <div className="footer-statement">
          <span className="eyebrow">
            <span className="eyebrow-mark" aria-hidden="true" />
            {brand}
          </span>
          <p className="footer-motto">
            Intelligence, engineered
            <br />
            <em>with intention.</em>
          </p>
          <Link href="/contact" className="btn btn-primary footer-cta">
            Start a Project
          </Link>
        </div>
        <div className="footer-grid">
          <div className="footer-brand">
            <Link href="/" className="wordmark">
              <BrandLockup companyName={companyName} />
              <span className="sr-only"> — home</span>
            </Link>
            <p>
              {tagline ||
                "An independent digital technology company engineering intelligent software, AI systems and extraordinary digital experiences."}
            </p>
            <p className="footer-brand-note">
              Written scope. Inspectable builds. Documented handover.
            </p>
          </div>
          <div className="footer-col">
            <h2>Capabilities</h2>
            <ul>
              <li>
                <Link href="/services">All ten capabilities</Link>
              </li>
              <li>
                <Link href="/services/ai-machine-learning">AI &amp; machine learning</Link>
              </li>
              <li>
                <Link href="/services/web-development">Website development</Link>
              </li>
              <li>
                <Link href="/services/custom-software-development">Custom software</Link>
              </li>
              <li>
                <Link href="/services/api-cloud-integration">API &amp; cloud integration</Link>
              </li>
            </ul>
          </div>
          <div className="footer-col">
            <h2>Navigate</h2>
            <ul>
              {SITE_NAV.map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>{item.label}</Link>
                </li>
              ))}
              <li>
                <Link href="/team">Team</Link>
              </li>
            </ul>
          </div>
          <div className="footer-col">
            <h2>Enquiries</h2>
            <ul>
              {email ? (
                <li>
                  <a href={`mailto:${email}`}>{email}</a>
                </li>
              ) : null}
              {phone ? <li>{phone}</li> : null}
              {socials.map((social) => (
                <li key={`${social.label}-${social.url}`}>
                  <a href={social.url} rel="noopener noreferrer me" target="_blank">
                    {social.label}
                  </a>
                </li>
              ))}
              {!hasContact ? (
                <li>
                  <Link href="/contact">Project enquiry form</Link>
                </li>
              ) : null}
              <li>
                <Link href="/contact">Start a Project</Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span className="footer-monogram" aria-hidden="true">
            <BrandMark variant="mono" />
          </span>
          <span>
            © {year} {brand}
          </span>
          <span className="cluster footer-legal">
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Use</Link>
            <Link href="/sign-in">Sign in</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
