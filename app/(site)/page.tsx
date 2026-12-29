import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  ArrowUpRight,
  Download,
  FileText,
  Linkedin,
  Github,
  Mail,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { HeroVisual } from '@/components/site/hero-visual';
import { SectionHeading } from '@/components/site/section-heading';
import { SkillsGrid } from '@/components/site/skills';
import { ExperienceTimeline } from '@/components/site/experience';
import { ProjectsGrid } from '@/components/site/work';
import { EducationCerts } from '@/components/site/education';
import { ContactSection } from '@/components/site/contact-section';
import { Reveal } from '@/components/ui/reveal';
import { EmptyState } from '@/components/ui/empty-state';
import {
  getActiveResume,
  getCertifications,
  getEducation,
  getExperience,
  getProfile,
  getProjects,
  getPublicStats,
  getSkills,
} from '@/lib/content';
import { getSettings } from '@/lib/settings';
import { parseList, safeJsonLd } from '@/lib/utils';

export const revalidate = 60;

export default async function HomePage() {
  const [settings, profile, categories, experience, projects, education, certifications, resume, stats] =
    await Promise.all([
      getSettings(),
      getProfile(),
      getSkills(),
      getExperience(),
      getProjects(),
      getEducation(),
      getCertifications(),
      getActiveResume(),
      getPublicStats(),
    ]);

  if (!profile) {
    return (
      <main className="container-page py-32">
        <EmptyState
          title="Profile not configured"
          description="Run `npm run setup` to seed the database, then sign in at /admin to fill in your profile."
        />
      </main>
    );
  }

  const sections = settings.sections;
  const interests = parseList(profile.interests);
  const featured = projects.slice(0, 4);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.fullName,
    jobTitle: 'Data Analytics & Business Intelligence',
    email: `mailto:${profile.email}`,
    url: settings.seo.canonicalBase,
    address: { '@type': 'PostalAddress', addressLocality: 'Agra', addressRegion: 'Uttar Pradesh', addressCountry: 'IN' },
    alumniOf: education.map((e) => ({ '@type': 'EducationalOrganization', name: e.institution })),
    knowsAbout: categories.flatMap((c) => c.skills.map((s) => s.name)),
    sameAs: [profile.linkedinUrl, profile.githubUrl].filter(Boolean),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      {sections.hero && (
        <section className="relative overflow-hidden pt-14 pb-16 sm:pt-20" aria-labelledby="hero-title">
          <div aria-hidden="true" className="grid-bg pointer-events-none absolute inset-x-0 top-0 h-[420px]" />
          <div aria-hidden="true" className="glow-orb pointer-events-none absolute -top-24 left-1/3 h-64 w-64" />

          <div className="container-page relative grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <Reveal>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="chip" style={{ color: 'rgb(var(--accent))' }}>
                    <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                    Available
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
                    {profile.location}
                  </span>
                </div>
              </Reveal>

              <Reveal delay={60}>
                <h1 id="hero-title" className="mt-6 text-display font-semibold">
                  {profile.fullName.split(' ')[0]}{' '}
                  <span className="text-muted">{profile.fullName.split(' ').slice(1).join(' ')}</span>
                  <br />
                  <span className="text-[0.62em] font-medium leading-[1.15] tracking-tight">
                    turns messy data into{' '}
                    <em className="font-serif italic" style={{ color: 'rgb(var(--accent))' }}>
                      decisions
                    </em>
                    .
                  </span>
                </h1>
              </Reveal>

              <Reveal delay={120}>
                <p className="mt-6 max-w-xl text-[15.5px] leading-[1.7] text-muted">{profile.subheadline}</p>
              </Reveal>

              <Reveal delay={180}>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  {resume ? (
                    <a href="/api/resume/download" className="btn btn-primary" data-umami-event="resume-download">
                      <Download className="h-4 w-4" /> Download resume
                    </a>
                  ) : (
                    <Link href="/resume" className="btn btn-ghost">
                      <FileText className="h-4 w-4" /> Resume
                    </Link>
                  )}
                  <Link href="/#work" className="btn btn-ghost">
                    View projects <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link href="/#contact" className="btn btn-quiet !px-2">
                    Contact me
                  </Link>
                </div>
              </Reveal>

              <Reveal delay={240}>
                <div className="mt-8 flex flex-wrap items-center gap-4 border-t pt-6" style={{ borderColor: 'rgb(var(--line))' }}>
                  <a
                    href={profile.linkedinUrl || '#'}
                    target="_blank"
                    rel="noopener noreferrer me"
                    className="inline-flex items-center gap-2 text-[13px] text-muted transition-colors hover:text-[rgb(var(--accent))]"
                  >
                    <Linkedin className="h-4 w-4" /> LinkedIn
                  </a>
                  {profile.githubUrl && (
                    <a
                      href={profile.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer me"
                      className="inline-flex items-center gap-2 text-[13px] text-muted transition-colors hover:text-[rgb(var(--accent))]"
                    >
                      <Github className="h-4 w-4" /> GitHub
                    </a>
                  )}
                  <a
                    href={`mailto:${profile.email}`}
                    className="inline-flex items-center gap-2 text-[13px] text-muted transition-colors hover:text-[rgb(var(--accent))]"
                  >
                    <Mail className="h-4 w-4" /> {profile.email}
                  </a>
                </div>
              </Reveal>
            </div>

            <Reveal delay={140}>
              <HeroVisual livePageViews={stats.pageViews} />
            </Reveal>
          </div>
        </section>
      )}

      {/* ── Proof strip ──────────────────────────────────────────────── */}
      {sections.metrics && (
        <section aria-label="Core capabilities" className="border-y py-4" style={{ borderColor: 'rgb(var(--line))' }}>
          <div className="container-page flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
              <span>Excel · Advanced Excel</span>
              <span aria-hidden="true">/</span>
              <span>Power Query</span>
              <span aria-hidden="true">/</span>
              <span>Power BI · DAX</span>
              <span aria-hidden="true">/</span>
              <span>Pivot Tables</span>
              <span aria-hidden="true">/</span>
              <span>JavaScript</span>
            </div>
            <div className="flex items-center gap-5 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
              <span>
                <strong className="text-[rgb(var(--text))]">{stats.projectCount}</strong> projects
              </span>
              <span>
                <strong className="text-[rgb(var(--text))]">{stats.pageViews.toLocaleString('en-IN')}</strong> visits
              </span>
            </div>
          </div>
        </section>
      )}

      {/* ── About ────────────────────────────────────────────────────── */}
      {sections.about && (
        <section id="about" aria-labelledby="about-title" className="scroll-mt-24 py-20">
          <div className="container-page">
            <SectionHeading
              index="01"
              eyebrow="About"
              title={
                <span id="about-title">
                  Between the spreadsheet and{' '}
                  <em className="italic" style={{ color: 'rgb(var(--accent))' }}>the story</em>.
                </span>
              }
            />

            <div className="mt-10 grid gap-10 lg:grid-cols-[1.35fr_0.65fr]">
              <Reveal>
                <div className="prose-ink max-w-2xl">
                  <p className="!text-[16px] !text-[rgb(var(--text))]">{profile.aboutIntro}</p>
                  {profile.aboutJourney && <p>{profile.aboutJourney}</p>}
                  {profile.philosophy && (
                    <blockquote
                      className="mt-6 rounded-2xl border-l-2 py-3 pl-5 pr-4"
                      style={{ borderColor: 'rgb(var(--accent))', background: 'rgb(var(--accent) / 0.05)' }}
                    >
                      <p className="!text-[14.5px] italic">{profile.philosophy}</p>
                    </blockquote>
                  )}
                </div>

                {interests.length > 0 && (
                  <div className="mt-8">
                    <p className="eyebrow mb-3">Focus &amp; interests</p>
                    <ul className="flex flex-wrap gap-2">
                      {interests.map((interest) => (
                        <li key={interest} className="chip normal-case tracking-normal">
                          <Sparkles className="h-3 w-3" style={{ color: 'rgb(var(--accent))' }} /> {interest}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </Reveal>

              <Reveal delay={100}>
                <aside className="card overflow-hidden">
                  <div className="relative aspect-[4/3] w-full" style={{ background: 'rgb(var(--elevated))' }}>
                    {profile.photoUrl ? (
                      <Image
                        src={profile.photoUrl}
                        alt={`Portrait of ${profile.fullName}`}
                        fill
                        sizes="(max-width: 1024px) 100vw, 360px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="grid h-full place-items-center text-center">
                        <div>
                          <div
                            className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border font-mono text-lg font-bold"
                            style={{ borderColor: 'rgb(var(--accent) / 0.4)', color: 'rgb(var(--accent))', background: 'rgb(var(--accent) / 0.08)' }}
                          >
                            AG
                          </div>
                          <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                            portrait placeholder
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                  <dl className="divide-y" style={{ borderColor: 'rgb(var(--line))' }}>
                    {[
                      { k: 'Based in', v: profile.location },
                      { k: 'Focus', v: 'Data analytics · BI · reporting' },
                      {
                        k: 'Education',
                        v: education[0] ? `${education[0].degree.split('(')[0]?.trim()}${education[0].isCurrent ? ' · in progress' : ''}` : '—',
                      },
                      { k: 'Status', v: profile.availability },
                    ].map((row) => (
                      <div key={row.k} className="flex items-start justify-between gap-3 px-4 py-3 text-[12.5px]">
                        <dt className="font-mono uppercase tracking-[0.14em] text-muted">{row.k}</dt>
                        <dd className="max-w-[62%] text-right font-medium">{row.v}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="border-t px-4 py-3" style={{ borderColor: 'rgb(var(--line))' }}>
                    <p className="flex items-center gap-2 text-[12px] text-muted">
                      <MapPin className="h-3.5 w-3.5" /> {profile.location}
                    </p>
                  </div>
                </aside>
              </Reveal>
            </div>
          </div>
        </section>
      )}

      {/* ── Skills ───────────────────────────────────────────────────── */}
      {sections.skills && (
        <section id="skills" aria-labelledby="skills-title" className="scroll-mt-24 border-t py-20" style={{ borderColor: 'rgb(var(--line))' }}>
          <div className="container-page">
            <SectionHeading
              index="02"
              eyebrow="Skills & expertise"
              title={
                <span id="skills-title">
                  The <em className="italic" style={{ color: 'rgb(var(--accent))' }}>toolkit</em>, grouped by what it does.
                </span>
              }
              description="No invented proficiency scores. Each group is what I actually use for that stage of the work."
            />
            <SkillsGrid categories={categories} />
          </div>
        </section>
      )}

      {/* ── Experience ───────────────────────────────────────────────── */}
      {sections.experience && experience.length > 0 && (
        <section id="experience" aria-labelledby="experience-title" className="scroll-mt-24 border-t py-20" style={{ borderColor: 'rgb(var(--line))' }}>
          <div className="container-page">
            <SectionHeading
              index="03"
              eyebrow="Experience"
              title={<span id="experience-title">Where the work has happened.</span>}
              description="Two roles so far: an analytics internship that earned a PPO, and the pre-sales seat it led to."
            />
            <ExperienceTimeline items={experience} />
          </div>
        </section>
      )}

      {/* ── Work ─────────────────────────────────────────────────────── */}
      {sections.work && (
        <section id="work" aria-labelledby="work-title" className="scroll-mt-24 border-t py-20" style={{ borderColor: 'rgb(var(--line))' }}>
          <div className="container-page">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionHeading
                index="04"
                eyebrow="Selected work"
                title={<span id="work-title">Dashboards, reports and builds.</span>}
                description="Each case study documents the problem, the method and the tools — including what is not finished yet."
              />
              <Link href="/projects" className="btn btn-ghost !min-h-10 !py-2 !text-[13px]">
                All projects <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {featured.length ? (
              <ProjectsGrid projects={featured} />
            ) : (
              <div className="mt-10">
                <EmptyState
                  title="No projects published yet"
                  description="Projects appear here as soon as they are published from /admin/projects."
                />
              </div>
            )}
          </div>
        </section>
      )}

      {/* ── Education & certifications ───────────────────────────────── */}
      {(sections.education || sections.certifications) && (
        <section id="education" aria-labelledby="education-title" className="scroll-mt-24 border-t py-20" style={{ borderColor: 'rgb(var(--line))' }}>
          <div className="container-page">
            <SectionHeading
              index="05"
              eyebrow="Education & certifications"
              title={<span id="education-title">The formal record.</span>}
              description="Degrees and certificates, with verification links where the issuer provides them."
            />
            <EducationCerts education={education} certifications={certifications} />
          </div>
        </section>
      )}

      {/* ── Resume ───────────────────────────────────────────────────── */}
      {sections.resume && (
        <section id="resume" aria-labelledby="resume-title" className="scroll-mt-24 border-t py-20" style={{ borderColor: 'rgb(var(--line))' }}>
          <div className="container-page">
            <Reveal>
              <div className="card relative overflow-hidden p-7 sm:p-10">
                <div aria-hidden="true" className="glow-orb pointer-events-none absolute -right-16 -top-16 h-56 w-56" />
                <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                  <div className="max-w-xl">
                    <p className="eyebrow">06 — Resume</p>
                    <h2 id="resume-title" className="mt-3 text-h2 font-semibold">
                      One page. Everything above, condensed.
                    </h2>
                    <p className="mt-3 text-[14.5px] leading-relaxed text-muted">
                      {resume
                        ? `Current version: ${resume.label} (v${resume.version}), updated ${new Date(resume.uploadedAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}.`
                        : 'The PDF has not been uploaded yet. Upload it once from the admin panel and every download link on this site updates automatically.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {resume ? (
                      <>
                        <a href="/api/resume/download" className="btn btn-primary">
                          <Download className="h-4 w-4" /> Download PDF
                        </a>
                        <Link href="/resume" className="btn btn-ghost">
                          <FileText className="h-4 w-4" /> View online
                        </Link>
                      </>
                    ) : (
                      <span className="chip" style={{ color: 'rgb(var(--accent))' }}>
                        upload pending — admin only
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* ── Contact ──────────────────────────────────────────────────── */}
      {sections.contact && (
        <div className="border-t" style={{ borderColor: 'rgb(var(--line))' }}>
          <ContactSection
            email={profile.email}
            linkedinUrl={profile.linkedinUrl}
            githubUrl={profile.githubUrl}
            location={profile.location}
            availability={profile.availability}
          />
        </div>
      )}
    </>
  );
}
