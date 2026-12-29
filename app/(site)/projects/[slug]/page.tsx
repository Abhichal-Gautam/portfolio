import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, CheckCircle2, ExternalLink, FileText, Github, Target, Wrench } from 'lucide-react';
import { CoverPlaceholder } from '@/components/ui/cover-placeholder';
import { getProjectBySlug, getProjects } from '@/lib/content';
import { getSettings } from '@/lib/settings';
import { ogImage } from '@/lib/seo';
import { AnalyticsBeacon } from '@/components/site/analytics-beacon';
import { Reveal } from '@/components/ui/reveal';
import { parseList, safeJsonLd } from '@/lib/utils';

export const revalidate = 60;

export async function generateStaticParams() {
  const projects = await getProjects();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) return { title: 'Project not found' };

  const settings = await getSettings();
  const description = project.tagline || project.summary.slice(0, 155);
  return {
    title: project.title,
    description,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: {
      type: 'article',
      title: project.title,
      description,
      url: `/projects/${project.slug}`,
      images: project.coverImage ? [{ url: project.coverImage, width: 1200, height: 630 }] : ogImage(settings),
      siteName: settings.siteName,
    },
    twitter: {
      card: 'summary_large_image',
      title: project.title,
      description,
      images: project.coverImage ? [{ url: project.coverImage }] : ogImage(settings),
    },
  };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [project, settings, all] = await Promise.all([getProjectBySlug(slug), getSettings(), getProjects()]);
  if (!project) notFound();

  const objectives = parseList(project.objectives);
  const findings = parseList(project.keyFindings);
  const tools = project.tools.split(',').map((t) => t.trim()).filter(Boolean);
  const index = all.findIndex((p) => p.id === project.id);
  const next = all[index + 1] ?? all[0];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: project.title,
    description: project.tagline || project.summary,
    author: { '@type': 'Person', name: settings.siteName },
    datePublished: project.createdAt.toISOString(),
    dateModified: project.updatedAt.toISOString(),
    keywords: tools.join(', '),
    url: `${settings.seo.canonicalBase}/projects/${project.slug}`,
  };

  /**
   * Case-study sections render in reading order and are numbered from whatever is
   * actually present, so the numbering never runs 01, 03, 05, 02, 04 when a field is empty.
   */
  const sections = [
    { key: 'problem', title: 'The problem', body: project.problem },
    { key: 'objectives', title: 'Objectives', items: objectives },
    { key: 'methodology', title: 'Methodology', body: project.methodology },
    {
      key: 'findings',
      title: 'Key findings',
      items: findings,
      emptyNote: 'Findings are published only once verified against the source data. Nothing is listed here yet.',
    },
    { key: 'results', title: 'Results & impact', body: project.results },
  ]
    .filter((section) => {
      if (section.items) return true; // objectives / findings always explain themselves
      return Boolean(section.body && section.body.trim().length > 0);
    })
    .map((section, i) => ({ ...section, index: String(i + 1).padStart(2, '0') }));

  return (
    <main className="pb-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <AnalyticsBeacon type="project_view" projectId={project.id} enabled={settings.analyticsEnabled} />

      <div className="container-page pt-10">
        <Link href="/projects" className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted transition-colors hover:text-[rgb(var(--accent))]">
          <ArrowLeft className="h-3.5 w-3.5" /> All projects
        </Link>

        <Reveal className="mt-8">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted">
            <span style={{ color: 'rgb(var(--accent))' }}>{project.category}</span>
            <span aria-hidden="true">·</span>
            <span>{project.viewCount} views</span>
            <span aria-hidden="true">·</span>
            <span>updated {project.updatedAt.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</span>
          </div>
          <h1 className="mt-4 max-w-3xl text-h2 text-[clamp(2rem,5vw,3.4rem)] font-semibold">{project.title}</h1>
          {project.tagline && <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-muted">{project.tagline}</p>}

          <div className="mt-7 flex flex-wrap items-center gap-2.5">
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary !min-h-10 !py-2 !text-[13px]">
                <ExternalLink className="h-3.5 w-3.5" /> Live project
              </a>
            )}
            {project.repoUrl && (
              <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost !min-h-10 !py-2 !text-[13px]">
                <Github className="h-3.5 w-3.5" /> Repository
              </a>
            )}
            {project.docUrl && (
              <a href={project.docUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost !min-h-10 !py-2 !text-[13px]">
                <FileText className="h-3.5 w-3.5" /> Source write-up
              </a>
            )}
          </div>
        </Reveal>

        {/* Cover */}
        <Reveal delay={80}>
          <div
            className={`relative mt-10 w-full overflow-hidden rounded-2xl border ${project.coverImage ? 'aspect-[16/8]' : 'aspect-[16/6]'}`}             style={{ borderColor: 'rgb(var(--line))', background: 'rgb(var(--elevated))' }}
          >
            {project.coverImage ? (
              <Image
                src={project.coverImage}
                alt={`${project.title} cover`}
                fill
                priority
                sizes="(max-width: 1200px) 100vw, 1200px"
                className="object-contain"
              />
            ) : (
              <CoverPlaceholder seed={project.slug} label={project.title} category={project.category} />
            )}
          </div>
        </Reveal>

        <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_300px]">
          <div className="min-w-0">
            {project.summary && (
              <Reveal>
                <p className="max-w-2xl text-[16px] leading-[1.75]">{project.summary}</p>
              </Reveal>
            )}

            {sections.map((section) => (
              <Reveal key={section.key} delay={40}>
                <section className="mt-10 border-t pt-8" style={{ borderColor: 'rgb(var(--line))' }}>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[11px] text-muted">{section.index}</span>
                    <h2 className="text-h3 font-semibold">{section.title}</h2>
                  </div>

                  {section.body && (
                    <div className="prose-ink mt-3 max-w-2xl whitespace-pre-line">
                      <p>{section.body}</p>
                    </div>
                  )}

                  {section.items && section.items.length > 0 && section.key === 'objectives' && (
                    <ul className="mt-4 space-y-2.5">
                      {section.items.map((item) => (
                        <li key={item} className="flex gap-2.5 text-[14.5px] leading-relaxed text-muted">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'rgb(var(--accent))' }} />
                          {item}
                        </li>
                      ))}
                    </ul>
                  )}

                  {section.items && section.items.length > 0 && section.key === 'findings' && (
                    <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                      {section.items.map((item) => (
                        <li key={item} className="card p-4 text-[13.5px] leading-relaxed text-muted">
                          {item}
                        </li>
                      ))}
                    </ul>
                  )}

                  {section.emptyNote && (!section.items || section.items.length === 0) && (
                    <p className="mt-3 text-[13.5px] leading-relaxed text-muted">{section.emptyNote}</p>
                  )}
                </section>
              </Reveal>
            ))}

            {project.images.length > 0 && (
              <section className="mt-10 border-t pt-8" style={{ borderColor: 'rgb(var(--line))' }}>
                <h2 className="text-h3 font-semibold">Dashboard previews &amp; screenshots</h2>
                <p className="mt-1 text-[12.5px] text-muted">Click any image to open it full size.</p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {project.images.map((image) => (
                    <figure key={image.id} className="overflow-hidden rounded-xl border" style={{ borderColor: 'rgb(var(--line))' }}>
                      <a href={image.url} target="_blank" rel="noopener noreferrer" className="block">
                        <div className="relative aspect-[16/10]">
                          <Image
                            src={image.url}
                            alt={image.alt || `${project.title} screenshot`}
                            fill
                            sizes="(max-width: 768px) 100vw, 50vw"
                            className="object-cover transition-transform duration-500 hover:scale-[1.02]"
                            loading="lazy"
                          />
                        </div>
                      </a>
                      {image.caption && <figcaption className="px-3 py-2 text-[12px] text-muted">{image.caption}</figcaption>}
                    </figure>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="card p-5">
              <p className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted">
                <Wrench className="h-3.5 w-3.5" /> Tools & technologies
              </p>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {tools.map((tool) => (
                  <li key={tool} className="chip normal-case tracking-normal">
                    {tool}
                  </li>
                ))}
                {tools.length === 0 && <li className="text-[13px] text-muted">—</li>}
              </ul>

              <div className="mt-5 border-t pt-4" style={{ borderColor: 'rgb(var(--line))' }}>
                <p className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted">
                  <Target className="h-3.5 w-3.5" /> At a glance
                </p>
                <dl className="mt-3 space-y-2 text-[12.5px]">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Category</dt>
                    <dd className="text-right font-medium">{project.category}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Views</dt>
                    <dd className="text-right font-medium">{project.viewCount}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Status</dt>
                    <dd className="text-right font-medium">{project.results ? 'Documented' : 'In progress'}</dd>
                  </div>
                </dl>
              </div>

              <Link href="/#contact" className="btn btn-ghost mt-5 w-full !min-h-9 !py-2 !text-[12.5px]">
                Discuss this work <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </aside>
        </div>

        {next && next.id !== project.id && (
          <Link href={`/projects/${next.slug}`} className="card card-hover mt-14 flex items-center justify-between gap-4 p-5">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Next project</p>
              <p className="mt-1 text-[15px] font-semibold">{next.title}</p>
            </div>
            <ArrowUpRight className="h-5 w-5" style={{ color: 'rgb(var(--accent))' }} />
          </Link>
        )}
      </div>
    </main>
  );
}
