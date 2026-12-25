import Link from "next/link";
import type { ProjectSummary, ServiceSummary } from "@company/shared";
import { BrandMark } from "@/components/site/BrandMark";
import { ServiceExplorer } from "@/components/site/ServiceExplorer";
import { WorkCard } from "@/components/site/WorkCard";

/* --------------------------------------------------------------------------
   BRAND INTRO — a quiet statement after the precision field
   -------------------------------------------------------------------------- */
export function BrandManifesto() {
  return (
    <section className="section manifesto" aria-labelledby="manifesto-title">
      <div className="container">
        <div className="manifesto-grid">
          <div className="manifesto-lead">
            <span className="eyebrow">
              <span className="eyebrow-mark" aria-hidden="true" />
              The studio
            </span>
            <h2 className="manifesto-statement" id="manifesto-title">
              Independent minds,
              <br />
              engineered for
              <br />
              <em>what comes next.</em>
            </h2>
          </div>
          <div className="manifesto-body">
            <p className="manifesto-lede">
              QERIS Technologies is an independent digital technology company. We
              transform ambitious ideas into intelligent digital products, advanced
              software and extraordinary digital experiences.
            </p>
            <p>
              Our work sits where intelligence, engineering and form meet. A single
              practice carries an idea from its first questions to a system that teams
              can run, inspect and trust — with clear scope, working previews and
              documentation handed over at launch.
            </p>
            <dl className="manifesto-pillars">
              <div>
                <dt>
                  <span>01</span>
                  Intelligence
                </dt>
                <dd>Systems that sense, reason and adapt to real work.</dd>
              </div>
              <div>
                <dt>
                  <span>02</span>
                  Engineering
                </dt>
                <dd>Software built to be tested, observed and maintained.</dd>
              </div>
              <div>
                <dt>
                  <span>03</span>
                  Form
                </dt>
                <dd>Interfaces and identities with clarity and presence.</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------------
   CAPABILITIES — all ten disciplines, with a single live instrument stage
   -------------------------------------------------------------------------- */
export function CapabilitiesSection({ services }: { services: ServiceSummary[] }) {
  return (
    <section className="section capabilities-band" aria-labelledby="capabilities-title" id="capabilities">
      <div className="container">
        <div className="section-intro section-intro--split">
          <div>
            <span className="eyebrow">
              <span className="eyebrow-mark" aria-hidden="true" />
              Capabilities
            </span>
            <h2 className="section-title" id="capabilities-title">
              Ten disciplines.
              <br />
              <em>One connected practice.</em>
            </h2>
          </div>
          <div className="section-intro-aside">
            <p>
              Every capability has its own scene because every discipline thinks
              differently. Hover or focus a discipline to bring its scene into view; open
              it to see the problems, approach and deliverables in full.
            </p>
            <Link href="/services" className="text-link text-link--arrow">
              Explore all capabilities
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M2 8h11M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </Link>
          </div>
        </div>
      </div>
      <div className="container">
        <ServiceExplorer services={services} headingLevel={3} />
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------------
   WORK — published projects, honest states
   -------------------------------------------------------------------------- */
export function WorkShowcase({ projects }: { projects: ProjectSummary[] }) {
  return (
    <section className="section work-band" aria-labelledby="home-work-title">
      <div className="container">
        <div className="section-intro section-intro--split">
          <div>
            <span className="eyebrow">
              <span className="eyebrow-mark" aria-hidden="true" />
              Selected work
            </span>
            <h2 className="section-title" id="home-work-title">
              Work, examined
              <br />
              <em>in the open.</em>
            </h2>
          </div>
          <div className="section-intro-aside">
            <p>
              Selected project write-ups: the problem, the approach and what was built.
              Internal demonstrations are labelled clearly and make no client or outcome
              claims.
            </p>
            <Link href="/work" className="text-link text-link--arrow">
              View the work index
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M2 8h11M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </Link>
          </div>
        </div>
        {projects.length > 0 ? (
          <div className="work-grid work-grid--home">
            {projects.map((project) => (
              <WorkCard key={project.id} project={project} />
            ))}
          </div>
        ) : (
          <div className="empty-state archive-empty archive-empty--pristine">
            <BrandMark className="empty-state-sigil" />
            <span className="eyebrow">Project archive · Awaiting publication</span>
            <h3 className="section-title-sm">No published projects yet</h3>
            <p>
              Project write-ups appear here as they are published. Until then, explore
              the capabilities or start a conversation about your own project.
            </p>
            <div className="archive-empty-actions">
              <Link href="/contact" className="btn btn-secondary">
                Start a Project
              </Link>
              <Link href="/services" className="btn btn-ghost">
                Explore capabilities
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------------
   PROCESS — four stages, editorial rhythm
   -------------------------------------------------------------------------- */
const PROCESS_STAGES = [
  {
    number: "01",
    title: "Discover & define",
    body: "We map the users, the task, the data and the constraints, then write the scope in plain language. Assumptions become decisions before a line of production code exists.",
  },
  {
    number: "02",
    title: "Architect & shape",
    body: "System boundaries, content models, interfaces and visual direction take shape together. You see the structure early, in diagrams and working prototypes rather than static promises.",
  },
  {
    number: "03",
    title: "Engineer & verify",
    body: "We build in inspectable passes on a staging environment, with automated tests, accessibility checks and responsive reviews. Where something is not tested or has a known limit, we say so.",
  },
  {
    number: "04",
    title: "Launch & hand over",
    body: "Deployment steps, environment variables, editing workflows and operating notes are documented. Accounts and infrastructure stay with you; the team can run what we built.",
  },
];

export function ProcessSequence() {
  return (
    <section className="section process-band" aria-labelledby="process-title">
      <div className="container">
        <div className="section-intro section-intro--split">
          <div>
            <span className="eyebrow">
              <span className="eyebrow-mark" aria-hidden="true" />
              How we work
            </span>
            <h2 className="section-title" id="process-title">
              The method behind
              <br />
              <em>the matter.</em>
            </h2>
          </div>
          <div className="section-intro-aside">
            <p>
              Ambition needs structure. Four deliberate stages turn a broad idea into a
              system that is delivered on purpose — and handed over without mystery.
            </p>
          </div>
        </div>
        <ol className="process-list">
          {PROCESS_STAGES.map((stage) => (
            <li className="process-step" key={stage.number}>
              <span className="process-number" aria-hidden="true">
                {stage.number}
              </span>
              <div className="process-step-body">
                <h3>{stage.title}</h3>
                <p>{stage.body}</p>
              </div>
              <span className="process-rule" aria-hidden="true" />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------------
   EXPERTISE — technology as a discipline, not a badge wall
   -------------------------------------------------------------------------- */
const EXPERTISE_STACK = [
  {
    label: "Experience",
    items: "TypeScript · React · Next.js · design systems · Three.js / WebGL · accessible interfaces",
  },
  {
    label: "Intelligence",
    items: "Python · LLM integration · retrieval pipelines · evaluation harnesses · applied ML",
  },
  {
    label: "Platform",
    items: "Cloudflare Workers · D1 · R2 · edge APIs · Firebase Authentication · integrations",
  },
  {
    label: "Delivery",
    items: "Automated tests · accessibility checks · CI pipelines · environment documentation",
  },
];

export function ExpertiseSection() {
  return (
    <section className="section expertise-band" aria-labelledby="expertise-title">
      <div className="container">
        <div className="expertise-layout">
          <div className="expertise-copy">
            <span className="eyebrow">
              <span className="eyebrow-mark" aria-hidden="true" />
              Technology & craft
            </span>
            <h2 className="section-title" id="expertise-title">
              Chosen for fitness,
              <br />
              <em>not fashion.</em>
            </h2>
            <p className="expertise-lede">
              Tools change; good engineering judgment does not. We choose technologies
              for what a project actually needs, keep the stack legible, and document
              why each piece is there.
            </p>
            <div className="expertise-quote">
              <BrandMark className="expertise-mark" />
              <p>
                “The measure of a system is how calmly it behaves on the day it leaves
                the studio.”
              </p>
            </div>
          </div>
          <div className="expertise-panel">
            <div className="expertise-panel-head">
              <span className="instrument-label">Working stack</span>
              <span className="instrument-label">Selected for purpose</span>
            </div>
            <dl className="expertise-rows">
              {EXPERTISE_STACK.map((row) => (
                <div className="expertise-row" key={row.label}>
                  <dt>{row.label}</dt>
                  <dd>{row.items}</dd>
                </div>
              ))}
            </dl>
            <div className="expertise-panel-foot">
              <span>Every engagement includes:</span>
              <ul>
                <li>Written scope and change notes</li>
                <li>Staging previews as work progresses</li>
                <li>Tests, accessibility checks and handover documentation</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------------
   COMPANY — honest studio statement
   -------------------------------------------------------------------------- */
export function CompanyChamber({ teamCount }: { teamCount: number }) {
  return (
    <section className="section company-band" aria-labelledby="company-title">
      <div className="container">
        <div className="company-panel">
          <span className="company-watermark" aria-hidden="true">
            <BrandMark variant="mono" />
          </span>
          <div className="company-copy">
            <span className="eyebrow">
              <span className="eyebrow-mark" aria-hidden="true" />
              The company
            </span>
            <h2 className="section-title" id="company-title">
              Built on method,
              <br />
              <em>not mythology.</em>
            </h2>
            <p>
              QERIS Technologies is an independent digital technology company. Profiles,
              project write-ups and insights are published as the team grows; every entry
              is real work, clearly labelled.
            </p>
            <p>
              We work in the open: scope is written, progress is shown in a staging
              environment, and the handover includes the documentation your team needs
              to keep the system healthy.
            </p>
            <div className="company-links">
              <Link href="/about" className="btn btn-secondary">
                About the studio
              </Link>
              {teamCount > 0 ? (
                <Link href="/team" className="btn btn-ghost">
                  Team profiles
                </Link>
              ) : null}
              <Link href="/contact" className="text-link text-link--arrow">
                Start a conversation
                <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M2 8h11M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.4" />
                </svg>
              </Link>
            </div>
          </div>
          <dl className="company-facts">
            <div>
              <dt>Practice</dt>
              <dd>Independent digital technology company</dd>
            </div>
            <div>
              <dt>Capabilities</dt>
              <dd>Ten connected disciplines</dd>
            </div>
            <div>
              <dt>Engagement</dt>
              <dd>Direct project enquiry, eight fields</dd>
            </div>
            <div>
              <dt>Handover</dt>
              <dd>Documented, owned by you</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------------
   FINAL INVITATION
   -------------------------------------------------------------------------- */
export function ConnectionFinale() {
  return (
    <section className="finale" aria-labelledby="finale-title">
      <div className="finale-art" aria-hidden="true">
        <span className="finale-arch finale-arch--1" />
        <span className="finale-arch finale-arch--2" />
        <span className="finale-arch finale-arch--3" />
        <span className="finale-prism" />
      </div>
      <div className="container finale-inner">
        <span className="eyebrow">
          <span className="eyebrow-mark" aria-hidden="true" />
          Start a project
        </span>
        <h2 className="finale-title" id="finale-title">
          Let&apos;s build what
          <br />
          <em>comes next.</em>
        </h2>
        <p className="finale-lede">
          Bring the idea, the constraint and the ambition. We will bring an engineering
          practice built around clarity, craft and systems that last.
        </p>
        <div className="finale-actions">
          <Link href="/contact" className="btn btn-primary btn-lg">
            <span>Start a Project</span>
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </Link>
          <Link href="/services" className="btn btn-ghost btn-lg">
            Explore Our Capabilities
          </Link>
        </div>
        <p className="finale-note">Eight-field project enquiry · no account required</p>
      </div>
    </section>
  );
}
