import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CANONICAL_SERVICES } from "@/lib/canonical";
import { isAnimationKey } from "@company/shared";
import { ServiceAnimation } from "@/components/animations/ServiceAnimation";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { JsonLd } from "@/components/site/JsonLd";
import { WorkCard } from "@/components/site/WorkCard";
import { loadService } from "@/lib/content";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return CANONICAL_SERVICES.map((service) => ({ slug: service.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await loadService(slug);
  if (result.state !== "ok") {
    return buildPageMetadata({ title: "Service", path: `/services/${slug}`, noIndex: true });
  }
  const service = result.service;
  return buildPageMetadata({
    title: service.seoTitle || service.name,
    absoluteTitle: Boolean(service.seoTitle),
    description: service.seoDescription || service.summary,
    path: `/services/${service.slug}`,
  });
}

export default async function ServiceDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const result = await loadService(slug);
  if (result.state === "not_found") notFound();
  if (result.state === "unavailable") {
    return (
      <div className="container section">
        <div className="unavailable-state">
          <h1 className="section-title-sm">Service page temporarily unavailable</h1>
          <p className="muted">
            The service page could not be loaded. Try again shortly or browse the
            services index.
          </p>
          <Link href="/services" className="text-link">
            Back to services
          </Link>
        </div>
      </div>
    );
  }
  const service = result.service;
  const worldIndex = CANONICAL_SERVICES.findIndex((item) => item.slug === service.slug);
  const variant =
    worldIndex % 3 === 1
      ? "detail-hero--inverted"
      : worldIndex % 3 === 2
        ? "detail-hero--wide"
        : "";
  const animKey = isAnimationKey(service.animationKey) ? service.animationKey : undefined;
  const jsonLd = [
    buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Services", path: "/services" },
      { name: service.name, path: `/services/${service.slug}` },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: service.name,
      description: service.summary,
      serviceType: service.name,
    },
  ];
  const sectionLinks = [
    service.problems.length > 0 ? { href: "#service-problems", label: "Problems" } : null,
    service.solutions.length > 0 ? { href: "#service-solutions", label: "What changes" } : null,
    { href: "#service-capabilities", label: "Approach" },
    service.approach.length > 0 ? { href: "#service-approach", label: "Delivery stages" } : null,
    { href: "#service-stack", label: "Stack & questions" },
    service.relatedProjects.length > 0 ? { href: "#service-related-work", label: "Related work" } : null,
  ].filter((item): item is { href: string; label: string } => item !== null);

  return (
    <div data-world={animKey} className="detail-page">
      <JsonLd data={jsonLd} />
      <div className="container">
        <div className="detail-breadcrumb-row">
          <Breadcrumbs
            items={[
              { name: "Home", path: "/" },
              { name: "Services", path: "/services" },
              { name: service.name, path: `/services/${service.slug}` },
            ]}
          />
        </div>
        <div className={`detail-hero ${variant}`.trim()}>
          <span className="detail-hero-watermark" aria-hidden="true">
            {worldIndex >= 0 ? String(worldIndex + 1).padStart(2, "0") : "SD"}
          </span>
          <div className="detail-hero-copy">
            {worldIndex >= 0 ? (
              <span className="instrument-label">
                Capability scene {String(worldIndex + 1).padStart(2, "0")} / 10
              </span>
            ) : null}
            <h1 className="display page-title">{service.name}</h1>
            {service.tagline ? <p className="service-tagline">{service.tagline}</p> : null}
            <p className="page-lede">{service.summary}</p>
            <div className="hero-actions">
              <Link
                href={`/contact?service=${encodeURIComponent(service.id)}`}
                className="btn btn-primary"
              >
                Enquire about this service
              </Link>
              <Link href="/services" className="btn btn-secondary">
                All services
              </Link>
            </div>
          </div>
          <ServiceAnimation animationKey={service.animationKey} compact />
        </div>
        <nav className="dossier-nav" aria-label="Service page sections">
          <span className="dossier-nav-label">Dossier index</span>
          <div className="dossier-nav-links">
            {sectionLinks.map((item) => (
              <a key={item.href} href={item.href}>
                {item.label}
              </a>
            ))}
          </div>
        </nav>
      </div>

      <div className="dossier">
        {service.problems.length > 0 ? (
          <div className="container">
            <section className="content-section" aria-labelledby="service-problems">
              <h2 id="service-problems">Problems we start from</h2>
              <div className="content-body">
                <div className="block-list block-list--indexed">
                  {service.problems.map((block) => (
                    <div className="block-item" key={block.title}>
                      <h3>{block.title}</h3>
                      <p>{block.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        ) : null}

        {service.solutions.length > 0 ? (
          <div className="container">
            <section className="content-section" aria-labelledby="service-solutions">
              <h2 id="service-solutions">What changes</h2>
              <div className="content-body">
                <div className="block-list block-list--indexed">
                  {service.solutions.map((block) => (
                    <div className="block-item" key={block.title}>
                      <h3>{block.title}</h3>
                      <p>{block.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        ) : null}

        <div className="container">
          <section className="content-section" aria-labelledby="service-capabilities">
            <h2 id="service-capabilities">How we approach it</h2>
            <div className="content-body">
              <p className="body-copy dossier-intro">{service.intro}</p>
              {service.capabilities.length > 0 ? (
                <div className="block-list block-list--indexed">
                  {service.capabilities.map((block) => (
                    <div className="block-item" key={block.title}>
                      <h3>{block.title}</h3>
                      <p>{block.body}</p>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </section>
        </div>

        {service.approach.length > 0 ? (
          <div className="container">
            <section className="content-section" aria-labelledby="service-approach">
              <h2 id="service-approach">Delivery stages</h2>
              <div className="content-body">
                <div className="block-list block-list--indexed block-list--stages">
                  {service.approach.map((block) => (
                    <div className="block-item" key={block.title}>
                      <h3>{block.title}</h3>
                      <p>{block.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        ) : null}

        <div className="container">
          <section className="content-section" aria-labelledby="service-stack">
            <h2 id="service-stack">Technologies and questions</h2>
            <div className="content-body">
              {service.technologies.length > 0 ? (
                <div className="stack stack-sm">
                  <span className="instrument-label">Tools used where they fit</span>
                  <ul className="tag-list" aria-label="Technologies">
                    {service.technologies.map((tech) => (
                      <li className="tag" key={tech}>
                        {tech}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {service.faqs.length > 0 ? (
                <div className="faq-list">
                  {service.faqs.map((faq) => (
                    <details className="faq-item" key={faq.question}>
                      <summary>{faq.question}</summary>
                      <p>{faq.answer}</p>
                    </details>
                  ))}
                </div>
              ) : null}
            </div>
          </section>
        </div>

        {service.relatedProjects.length > 0 ? (
          <section className="section band-sunken service-related" aria-labelledby="service-related-work">
            <div className="container">
              <div className="section-head">
                <span className="instrument-label">Evidence</span>
                <h2 className="section-title" id="service-related-work">
                  Related work
                </h2>
                <p className="lede">Published projects linked to this service.</p>
              </div>
              <div className="work-grid">
                {service.relatedProjects.map((project) => (
                  <WorkCard project={project} key={project.id} />
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <section className="section service-cta">
          <div className="container">
            <div className="cta-band">
              <div>
                <h2>Discuss your {service.name} project</h2>
                <p>
                  Use the enquiry form and choose this service. Include constraints,
                  budget band and any reference links.
                </p>
              </div>
              <Link
                href={`/contact?service=${encodeURIComponent(service.id)}`}
                className="btn btn-primary"
              >
                Start an enquiry
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
