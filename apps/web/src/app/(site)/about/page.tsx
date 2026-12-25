import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "About",
    description:
      "How QERIS Technologies scopes, builds, verifies and hands over software systems — with written scope, visible progress and documented handover.",
    path: "/about",
  });
}

export default function AboutPage() {
  return (
    <>
      <div className="container dossier about-dossier">
        <div className="page-header" data-page="about">
          <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "About", path: "/about" }]} />
          <div className="page-header-copy">
            <span className="instrument-label">Working method</span>
            <h1 className="display page-title">About</h1>
            <p className="page-lede">
              QERIS Technologies is an independent digital technology company organised
              around systems: how they are specified, built, tested and handed over. One
              practice carries an idea from its first questions to long-term operation.
            </p>
          </div>
          <ul className="page-facts" aria-label="About overview">
            <li>Ten connected services</li>
            <li>Written scope and documented handover</li>
            <li>Independent digital technology company</li>
          </ul>
        </div>

        <section className="content-section" aria-labelledby="about-focus">
          <h2 id="about-focus">What we focus on</h2>
          <div className="content-body">
            <p className="body-copy">
              We work on ten connected services: AI and machine learning, website
              development, mobile apps, custom software, workflow automation,
              e-commerce, data analytics and BI, UI/UX design, branding and identity,
              and API/cloud integration. Each service page explains the problems it
              addresses and the approach in plain terms.
            </p>
            <p className="body-copy">
              Most projects use more than one service. A content website may need an
              editing dashboard and a search-friendly content model. An automation may
              need a review screen for the cases a rule cannot decide. We scope those
              connections explicitly instead of treating each service as an isolated
              deliverable.
            </p>
          </div>
        </section>

        <section className="content-section" aria-labelledby="about-method">
          <h2 id="about-method">How we work</h2>
          <div className="content-body">
            <div className="principle-list">
              <div className="principle">
                <h3>Write the scope first</h3>
                <p>
                  Before build work starts, the scope names the users, the tasks, the
                  data available, the constraints and what is out of scope. Changes are
                  written down rather than assumed.
                </p>
              </div>
              <div className="principle">
                <h3>Build in inspectable passes</h3>
                <p>
                  Work is shown in a staging environment as it takes shape. You review
                  real pages, real forms and real admin screens rather than static
                  mockups alone.
                </p>
              </div>
              <div className="principle">
                <h3>Test before claiming</h3>
                <p>
                  Type checks, unit tests, integration tests, accessibility checks and
                  responsive reviews run before launch. Where something is not tested or
                  has a known limit, we say so.
                </p>
              </div>
              <div className="principle">
                <h3>Hand over with documentation</h3>
                <p>
                  Deployment steps, environment variables, content editing and
                  operational tasks are documented. Credentials and infrastructure stay
                  in accounts owned by you.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="content-section content-section--chamber" aria-labelledby="about-site">
          <h2 id="about-site">This website, in practice</h2>
          <div className="content-body">
            <p className="body-copy">
              This site is itself an example of the systems we describe. Public pages
              are rendered on the server for fast loading and current content. Content,
              enquiries, media and settings are managed through a private dashboard,
              with server-side verification for the single administrator account.
            </p>
            <p className="body-copy">
              Enquiries are stored privately. If email confirmation is enabled, the
              confirmation screen tells you whether a message was sent, and the form
              never claims delivery when it did not happen. Payment details, if shown,
              are direct instructions — there is no payment gateway or checkout on this
              site.
            </p>
            <p className="body-copy">
              Team profiles, project dossiers, testimonials and articles are published
              as they become available, and every entry is real work.
            </p>
            <div className="link-row">
              <Link href="/team" className="btn btn-secondary btn-sm">
                Team
              </Link>
              <Link href="/services" className="btn btn-secondary btn-sm">
                Services
              </Link>
              <Link href="/contact" className="btn btn-secondary btn-sm">
                Contact
              </Link>
            </div>
          </div>
        </section>
      </div>

      <section className="section">
        <div className="container">
          <div className="cta-band">
            <div>
              <span className="instrument-label">Next step</span>
              <h2>Start with a clear brief</h2>
              <p>
                Share the task, the constraints and a budget band. Add reference links
                if you have them, and we will reply by email.
              </p>
            </div>
            <Link href="/contact" className="btn btn-primary">
              Start an enquiry
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
