import 'server-only';
import { cache } from 'react';
import { db } from '@/lib/db';

export const getProfile = cache(async () => db.profile.findUnique({ where: { id: 'main' } }));

export const getSkills = cache(async () =>
  db.skillCategory.findMany({
    orderBy: { sortOrder: 'asc' },
    include: { skills: { where: { isVisible: true }, orderBy: { sortOrder: 'asc' } } },
  }),
);

export const getExperience = cache(async () =>
  db.experience.findMany({ where: { isVisible: true }, orderBy: [{ sortOrder: 'asc' }, { startDate: 'desc' }] }),
);

export const getEducation = cache(async () =>
  db.education.findMany({ where: { isVisible: true }, orderBy: { sortOrder: 'asc' } }),
);

export const getCertifications = cache(async () =>
  db.certification.findMany({ where: { isVisible: true }, orderBy: { sortOrder: 'asc' } }),
);

export const getProjects = cache(async () =>
  db.project.findMany({
    where: { status: 'PUBLISHED' },
    orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }],
    include: { images: { orderBy: { sortOrder: 'asc' } } },
  }),
);

export const getProjectBySlug = cache(async (slug: string) =>
  db.project.findFirst({
    where: { slug, status: 'PUBLISHED' },
    include: { images: { orderBy: { sortOrder: 'asc' } } },
  }),
);

export const getActiveResume = cache(async () =>
  db.resumeFile.findFirst({ where: { isActive: true }, orderBy: { uploadedAt: 'desc' } }),
);

export const getPublicStats = cache(async () => {
  const [pageViews, uniqueSessions, projectViews, resumeDownloads, projectCount] = await Promise.all([
    db.analyticsEvent.count({ where: { type: 'page_view' } }),
    db.analyticsEvent.findMany({ where: { type: 'page_view' }, select: { sessionId: true }, distinct: ['sessionId'] }),
    db.analyticsEvent.count({ where: { type: 'project_view' } }),
    db.resumeFile.aggregate({ _sum: { downloads: true } }),
    db.project.count({ where: { status: 'PUBLISHED' } }),
  ]);
  return {
    pageViews,
    uniqueVisitors: uniqueSessions.length,
    projectViews,
    resumeDownloads: resumeDownloads._sum.downloads ?? 0,
    projectCount,
  };
});
