import Link from 'next/link';
import { ArrowUpRight, Linkedin, Github, Mail } from 'lucide-react';
import { Logo } from '@/components/ui/logo';

export function Footer({
  siteName,
  email,
  linkedinUrl,
  githubUrl,
  location,
  privacy,
  nav,
}: {
  siteName: string;
  email: string;
  linkedinUrl: string;
  githubUrl: string;
  location: string;
  privacy: { enabled: boolean; text: string };
  nav: { label: string; href: string; enabled: boolean }[];
}) {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-24 border-t" style={{ borderColor: 'rgb(var(--line))' }}>
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Link href="/" className="rounded-lg">
            <Logo label={siteName} />
          </Link>
          <p className="mt-4 max-w-xs text-[13.5px] leading-relaxed text-muted">
            Data analytics, business intelligence and dashboard development. Based in {location}.
          </p>
          <div className="mt-5 flex items-center gap-2">
            <a
              href={`mailto:${email}`}
              aria-label={`Email ${siteName}`}
              className="grid h-9 w-9 place-items-center rounded-full border text-muted transition-colors hover:text-[rgb(var(--accent))]"
              style={{ borderColor: 'rgb(var(--line))' }}
            >
              <Mail className="h-4 w-4" />
            </a>
            {linkedinUrl && (
              <a
                href={linkedinUrl}
                target="_blank"
                rel="noopener noreferrer me"
                aria-label="LinkedIn profile"
                className="grid h-9 w-9 place-items-center rounded-full border text-muted transition-colors hover:text-[rgb(var(--accent))]"
                style={{ borderColor: 'rgb(var(--line))' }}
              >
                <Linkedin className="h-4 w-4" />
              </a>
            )}
            {githubUrl && (
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer me"
                aria-label="GitHub profile"
                className="grid h-9 w-9 place-items-center rounded-full border text-muted transition-colors hover:text-[rgb(var(--accent))]"
                style={{ borderColor: 'rgb(var(--line))' }}
              >
                <Github className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>

        <nav aria-label="Footer" className="text-[13.5px]">
          <p className="eyebrow mb-3">Navigate</p>
          <ul className="space-y-2">
            {nav.filter((n) => n.enabled).map((item) => (
              <li key={item.href + item.label}>
                <Link href={item.href} className="text-muted transition-colors hover:text-[rgb(var(--text))]">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="text-[13.5px]">
          <p className="eyebrow mb-3">Elsewhere</p>
          <ul className="space-y-2">
            {linkedinUrl && (
              <li>
                <a
                  href={linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-muted transition-colors hover:text-[rgb(var(--text))]"
                >
                  LinkedIn <ArrowUpRight className="h-3 w-3" />
                </a>
              </li>
            )}
            <li>
              <Link href="/projects" className="text-muted transition-colors hover:text-[rgb(var(--text))]">
                All projects
              </Link>
            </li>
            <li>
              <Link href="/resume" className="text-muted transition-colors hover:text-[rgb(var(--text))]">
                Resume
              </Link>
            </li>
          </ul>
        </div>
      </div>

      {privacy.enabled && (
        <div className="container-page pb-8">
          <details className="rounded-xl border px-4 py-3 text-[12.5px] text-muted" style={{ borderColor: 'rgb(var(--line))' }}>
            <summary className="cursor-pointer font-medium text-[rgb(var(--text))]">Privacy &amp; cookies</summary>
            <p className="mt-2 leading-relaxed">{privacy.text}</p>
          </details>
        </div>
      )}

      <div className="border-t" style={{ borderColor: 'rgb(var(--line))' }}>
        <div className="container-page flex flex-col items-start justify-between gap-2 py-5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted sm:flex-row sm:items-center">
          <p>
            © {year} {siteName}
          </p>
          <p>Built with Next.js · Prisma · Tailwind</p>
        </div>
      </div>
    </footer>
  );
}
