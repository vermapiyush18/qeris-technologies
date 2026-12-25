import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { ServiceExplorer } from "@/components/site/ServiceExplorer";
import { loadServices } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Capabilities",
    description:
      "Ten connected capabilities: AI and machine learning, website development, mobile apps, custom software, workflow automation, e-commerce, data analytics, UI/UX design, branding and API/cloud integration.",
    path: "/services",
  });
}

const PRINCIPLES = [
  {
    number: "01",
    title: "One practice, ten disciplines",
    body: "Most products need several capabilities at once. We scope the connections between them explicitly so the system behaves as one piece rather than a set of separate deliverables.",
  },
  {
    number: "02",
    title: "A working visual for every field",
    body: "Each capability is paired with its own working scene — a distinct silhouette, material story and motion logic — to make its way of thinking tangible before you read a word.",
  },
  {
    number: "03",
    title: "Written scope, inspectable builds",
    body: "Every engagement starts with a clear definition of the task and ends with documented handover. Progress is reviewed on real pages, real forms and real systems.",
  },
];

export default async function ServicesPage() {
  const services = await loadServices();
  return (
    <>
      <div className="container">
        <div className="page-header" data-page="services">
          <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Capabilities", path: "/services" }]} />
          <div className="page-header-copy">
            <span className="eyebrow">
              <span className="eyebrow-mark" aria-hidden="true" />
              Capability atlas
            </span>
            <h1 className="display page-title">Services</h1>
            <p className="page-lede">
              Ten disciplines, each with its own way of seeing the problem. Select a
              capability to bring its scene into view and open its full working
              dossier.
            </p>
          </div>
          <ul className="page-facts" aria-label="Services overview">
            <li>Ten connected capabilities</li>
            <li>A working scene for each</li>
            <li>Scope · architecture · build · handover</li>
          </ul>
        </div>
      </div>

      <section className="section-tight" aria-label="Capability explorer">
        <div className="container">
          <ServiceExplorer services={services} headingLevel={2} />
        </div>
      </section>

      <section className="section" aria-labelledby="services-practice-title">
        <div className="container">
          <div className="section-intro section-intro--split">
            <div>
              <span className="eyebrow">
                <span className="eyebrow-mark" aria-hidden="true" />
                How to read this atlas
              </span>
              <h2 className="section-title" id="services-practice-title">
                Ten ways of thinking.
                <br />
                <em>One standard of craft.</em>
              </h2>
            </div>
            <div className="section-intro-aside">
              <p>
                Each capability page sets out the problems we start from, what changes
                when the work is done, the delivery stages and the questions teams ask
                before committing to a scope.
              </p>
            </div>
          </div>
          <div className="principle-list">
            {PRINCIPLES.map((item) => (
              <div className="principle" key={item.number}>
                <span className="instrument-label">{item.number}</span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-tight" aria-label="Start an enquiry">
        <div className="container">
          <div className="cta-band">
            <div>
              <span className="instrument-label">Not sure where to begin?</span>
              <h2>Describe the task. We will map the scope.</h2>
              <p>
                Share the constraints, the users and a budget band. We will suggest the
                right combination of capabilities — or say plainly when it is not a fit.
              </p>
            </div>
            <Link href="/contact" className="btn btn-primary btn-lg">
              Start a Project
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
