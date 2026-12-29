import type { Metadata } from 'next';
import { getSettings } from '@/lib/settings';
import { ogImage } from '@/lib/seo';
import { getProjects } from '@/lib/content';
import { ProjectsGrid } from '@/components/site/work';
import { SectionHeading } from '@/components/site/section-heading';
import { EmptyState } from '@/components/ui/empty-state';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return {
    title: 'Projects',
    description:
      "Case studies in business intelligence, data analytics and front-end development — problem, method, tools and outcomes.",
    alternates: { canonical: '/projects' },
    openGraph: {
      type: 'website',
      title: `Projects · ${settings.siteName}`,
      description: settings.siteDescription,
      url: '/projects',
      siteName: settings.siteName,
      images: ogImage(settings),
    },
    twitter: {
      card: 'summary_large_image',
      title: `Projects · ${settings.siteName}`,
      description: settings.siteDescription,
      images: ogImage(settings),
    },
  };
}

export default async function ProjectsPage() {
  const projects = await getProjects();

  return (
    <main className="py-16">
      <div className="container-page">
        <SectionHeading
          eyebrow="Work archive"
          title="Every published project."
          description="Case studies are updated as work progresses — anything unfinished is labelled as such rather than rounded up."
        />
        {projects.length ? (
          <ProjectsGrid projects={projects} />
        ) : (
          <div className="mt-10">
            <EmptyState
              title="Nothing published yet"
              description="Projects published from the admin dashboard appear here automatically."
            />
          </div>
        )}
      </div>
    </main>
  );
}
