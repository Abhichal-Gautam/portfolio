import type { Metadata } from 'next';
import { getSettings } from '@/lib/settings';
import { ogImage } from '@/lib/seo';
import { Download, ExternalLink, FileText } from 'lucide-react';
import { getActiveResume, getProfile } from '@/lib/content';
import { EmptyState } from '@/components/ui/empty-state';
import { Reveal } from '@/components/ui/reveal';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return {
    title: 'Resume',
    description:
      "View or download the current resume of Abhichal Gautam — data analytics, business intelligence and reporting.",
    alternates: { canonical: '/resume' },
    openGraph: {
      type: 'website',
      title: `Resume · ${settings.siteName}`,
      description: settings.siteDescription,
      url: '/resume',
      siteName: settings.siteName,
      images: ogImage(settings),
    },
    twitter: {
      card: 'summary_large_image',
      title: `Resume · ${settings.siteName}`,
      description: settings.siteDescription,
      images: ogImage(settings),
    },
  };
}

export default async function ResumePage({
  searchParams,
}: {
  searchParams: Promise<{ missing?: string }>;
}) {
  const [resume, profile] = await Promise.all([getActiveResume(), getProfile()]);
  const { missing } = await searchParams;
  // Same-origin inline stream: a Blob-hosted PDF cannot be framed under frame-src 'self'.
  const pdfUrl = resume ? '/api/resume/view' : '';

  return (
    <main className="py-16">
      <div className="container-page">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Resume</p>
              <h1 className="mt-3 text-h2 font-semibold">{profile?.fullName ?? 'Resume'}</h1>
              <p className="mt-2 font-mono text-[11.5px] text-muted">
                {resume
                  ? `${resume.fileName} · ${(resume.sizeBytes / 1024).toFixed(0)} KB · v${resume.version} · ${resume.downloads} downloads`
                  : 'No resume published yet'}
              </p>
            </div>
            {resume && (
              <a href="/api/resume/download" className="btn btn-primary">
                <Download className="h-4 w-4" /> Download PDF
              </a>
            )}
          </div>
        </Reveal>

        {missing && (
          <div
            role="alert"
            className="mt-6 rounded-xl border px-4 py-3 text-[13px] text-amber-500"
            style={{ borderColor: 'rgb(245 158 11 / 0.35)', background: 'rgb(245 158 11 / 0.07)' }}
          >
            That download link pointed to a file that no longer exists. Please try again shortly.
          </div>
        )}

        <Reveal delay={80}>
          <div className="mt-8">
            {resume ? (
              <div className="overflow-hidden rounded-2xl border" style={{ borderColor: 'rgb(var(--line))' }}>
                {/* Header strip: the PDF plugin is the browser's, so give people a way out of it. */}
                <div
                  className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3"
                  style={{ borderColor: 'rgb(var(--line))', background: 'rgb(var(--elevated))' }}
                >
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                    {resume.fileName} · PDF
                  </p>
                  <a
                    href={pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[12.5px] font-medium"
                    style={{ color: 'rgb(var(--accent))' }}
                  >
                    Open in a new tab <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                {/* Desktop: inline preview. Mobile browsers handle PDF embeds badly, so small
                    screens get a card with the download action instead of a blank frame. */}
                <iframe
                  src={pdfUrl}
                  title={`${profile?.fullName ?? 'Resume'} PDF`}
                  className="hidden h-[80vh] w-full bg-elevated sm:block"
                  loading="lazy"
                />

                <div className="flex flex-col items-start gap-4 p-6 sm:hidden">
                  <div className="flex items-center gap-3">
                    <span
                      className="grid h-11 w-11 place-items-center rounded-xl"
                      style={{ background: 'rgb(var(--accent) / 0.12)', color: 'rgb(var(--accent))' }}
                    >
                      <FileText className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-[14px] font-semibold">Resume PDF</p>
                      <p className="text-[12px] text-muted">
                        {Math.round(resume.sizeBytes / 1024)} KB · version {resume.version}
                      </p>
                    </div>
                  </div>
                  <a href="/api/resume/download" className="btn-primary w-full justify-center">
                    <Download className="h-4 w-4" /> Download PDF
                  </a>
                  <p className="text-[12px] leading-relaxed text-muted">
                    Inline PDF previews do not work reliably on phones, so the full document is one tap away.
                  </p>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={<FileText className="h-6 w-6" />}
                title="Resume not uploaded yet"
                description="Only the site administrator can publish a resume. Once one is uploaded at /admin/resume, it appears here and every download link updates automatically."
              />
            )}
          </div>
        </Reveal>

        {resume && (
          <p className="mt-4 text-[12px] text-muted">
            If the inline preview stays blank, your browser is blocking its PDF plugin — use{' '}
            <a href={pdfUrl} target="_blank" rel="noopener noreferrer" className="underline">open in a new tab</a> or the
            download button above. Previous versions are retained privately in the admin panel; this page always serves
            the current active version.
          </p>
        )}
      </div>
    </main>
  );
}
