import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, Github, Eye, ExternalLink } from 'lucide-react';
import { Reveal } from '@/components/ui/reveal';
import { CoverPlaceholder } from '@/components/ui/cover-placeholder';
import type { Project, ProjectImage } from '@prisma/client';

type ProjectWithImages = Project & { images: ProjectImage[] };

export function ProjectCard({ project, index }: { project: ProjectWithImages; index: number }) {
  const cover = project.coverImage || project.images[0]?.url || '';
  const tools = project.tools.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 4);

  return (
    <Reveal as="article" delay={index * 70} className="h-full">
      <div className="card card-hover group relative flex h-full flex-col overflow-hidden">
        <Link href={`/projects/${project.slug}`} className="absolute inset-0 z-10" aria-label={`Open case study: ${project.title}`}>
          <span className="sr-only">{project.title}</span>
        </Link>

        <div className="relative aspect-[16/9] w-full overflow-hidden border-b" style={{ borderColor: 'rgb(var(--line))', background: 'rgb(var(--elevated))' }}>
          {cover ? (
            <Image
              src={cover}
              alt={project.images[0]?.alt || `${project.title} preview`}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              loading="lazy"
            />
          ) : (
            <CoverPlaceholder seed={project.slug} label={project.title} category={project.category} />
          )}
        </div>

        <div className="flex flex-1 flex-col p-5">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
            <span>{project.category}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3 w-3" /> {project.viewCount}
            </span>
            {project.featured && (
              <span
                className="rounded-full px-2 py-0.5 text-[9.5px] font-semibold tracking-wider"
                style={{ background: 'rgb(var(--accent) / 0.14)', color: 'rgb(var(--accent))' }}
              >
                featured
              </span>
            )}
          </div>
          <h3 className="mt-2 text-[17px] font-semibold tracking-tight">
            {project.title}
            <ArrowUpRight className="ml-1 inline h-4 w-4 -translate-y-0.5 text-muted transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-[rgb(var(--accent))]" />
          </h3>
          <p className="mt-2 line-clamp-3 text-[13.5px] leading-relaxed text-muted">{project.tagline || project.summary}</p>

          <div className="mt-auto pt-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Built with</p>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-wide text-muted">{tools.join(' / ') || '—'}</p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="btn btn-ghost !min-h-8 !px-3 !py-1.5 !text-[12px]">Read case study</span>
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative z-20 inline-flex items-center gap-1 text-[12px] text-muted transition-colors hover:text-[rgb(var(--accent))]"
                >
                  <ExternalLink className="h-3 w-3" /> Live
                </a>
              )}
              {project.repoUrl && (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative z-20 inline-flex items-center gap-1 text-[12px] text-muted transition-colors hover:text-[rgb(var(--accent))]"
                >
                  <Github className="h-3 w-3" /> Code
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </Reveal>
  );
}

export function ProjectsGrid({ projects }: { projects: ProjectWithImages[] }) {
  return (
    <div className="mt-10 grid gap-5 md:grid-cols-2">
      {projects.map((project, i) => (
        <ProjectCard key={project.id} project={project} index={i} />
      ))}
    </div>
  );
}
