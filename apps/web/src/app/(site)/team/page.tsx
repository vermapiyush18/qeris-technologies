import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { BrandMark } from "@/components/site/BrandMark";
import { getTeam } from "@/lib/server-api";
import { buildPageMetadata } from "@/lib/seo";
import { initials, resolveMediaUrl } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: "Team",
    description: "The people behind QERIS Technologies: published profiles with role, background, skills and links.",
    path: "/team",
  });
}

export default async function TeamPage() {
  const result = await getTeam();
  const team = result.ok ? result.data : [];
  return (
    <>
      <div className="container">
        <div className="page-header" data-page="team">
          <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Team", path: "/team" }]} />
          <div className="page-header-copy">
            <span className="instrument-label">People</span>
            <h1 className="display page-title">Team</h1>
            <p className="page-lede">
              The people behind the work. Profiles are published as the team grows,
              with role, background, skills and optional links.
            </p>
          </div>
          <ul className="page-facts" aria-label="Team page overview">
            <li>Published profiles only</li>
            <li>Role, background and skills</li>
            <li>Real people, clearly presented</li>
          </ul>
        </div>
      </div>
      <section className="section-tight" aria-label="Team profiles">
        <div className="container">
          {!result.ok ? (
            <div className="unavailable-state">
              <h2 className="section-title-sm">Team profiles are temporarily unavailable</h2>
              <p className="muted">The team list could not be loaded. Try again shortly.</p>
            </div>
          ) : team.length === 0 ? (
            <div className="empty-state archive-empty archive-empty--pristine">
              <BrandMark className="empty-state-sigil" />
              <span className="instrument-label">Team archive · Awaiting publication</span>
              <h2 className="section-title-sm">No team profiles published yet</h2>
              <p className="muted">
                Team profiles are published here as the team grows. Each includes a
                name, role, short biography, skills and optional links.
              </p>
              <div className="archive-empty-actions">
                <Link href="/about" className="text-link">
                  How we work
                </Link>
              </div>
            </div>
          ) : (
            <div className="team-grid">
              {team.map((member) => (
                <article className="team-card" key={member.id}>
                  <div className="portrait">
                    {member.imageUrl ? (
                      <img
                        src={resolveMediaUrl(member.imageUrl) ?? undefined}
                        alt={member.imageAltText || member.name}
                        loading="lazy"
                        width={340}
                        height={425}
                      />
                    ) : (
                      <span className="portrait-monogram" aria-hidden="true">
                        {initials(member.name)}
                      </span>
                    )}
                  </div>
                  <div>
                    <h2>
                      {member.name}
                    </h2>
                    <p className="team-role">{member.role}</p>
                    {member.bio ? <p className="team-bio">{member.bio}</p> : null}
                    {member.skills.length > 0 ? (
                      <ul className="tag-list team-skills" aria-label="Skills">
                        {member.skills.map((skill) => (
                          <li className="tag" key={skill}>
                            {skill}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {member.socials.length > 0 ? (
                      <div className="team-socials">
                        {member.socials.map((social) => (
                          <a
                            key={`${social.label}-${social.url}`}
                            href={social.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-link"
                          >
                            {social.label}
                          </a>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
