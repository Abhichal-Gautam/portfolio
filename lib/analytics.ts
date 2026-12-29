import { db } from '@/lib/db';

export type EventType = 'page_view' | 'project_view' | 'resume_download' | 'contact_submit';

const BOT_UA = /(bot|crawler|spider|crawl|slurp|bingpreview|headlesschrome|lighthouse|facebookexternalhit|preview)/i;

export function isBot(userAgent: string | null | undefined) {
  return !userAgent || BOT_UA.test(userAgent);
}

export function deviceFrom(userAgent: string | null | undefined) {
  if (!userAgent) return 'unknown';
  if (/iPad|Tablet/i.test(userAgent)) return 'tablet';
  if (/Mobi|Android|iPhone/i.test(userAgent)) return 'mobile';
  return 'desktop';
}

export async function trackEvent(input: {
  type: EventType;
  path?: string;
  projectId?: string | null;
  referrer?: string;
  sessionId?: string;
  userAgent?: string | null;
}) {
  if (isBot(input.userAgent)) return null;
  return db.analyticsEvent.create({
    data: {
      type: input.type,
      path: (input.path ?? '').slice(0, 300),
      projectId: input.projectId ?? null,
      referrer: normalizeReferrer(input.referrer),
      sessionId: (input.sessionId ?? '').slice(0, 64),
      device: deviceFrom(input.userAgent),
    },
  });
}

export function normalizeReferrer(referrer?: string | null): string {
  if (!referrer) return 'direct';
  try {
    const url = new URL(referrer);
    const selfHost = process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL).host : null;
    if (selfHost && url.host === selfHost) return 'internal';
    return url.hostname.replace(/^www\./, '').slice(0, 120);
  } catch {
    return 'direct';
  }
}

function startOfDay(d = new Date()) {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export type AnalyticsSummary = Awaited<ReturnType<typeof getAnalyticsSummary>>;

export async function getAnalyticsSummary(days = 30) {
  const since = startOfDay(new Date(Date.now() - (days - 1) * 24 * 60 * 60 * 1000));

  const [events, messages, resumeDownloads, totalProjects] = await Promise.all([
    db.analyticsEvent.findMany({
      where: { createdAt: { gte: since } },
      select: { type: true, sessionId: true, path: true, referrer: true, createdAt: true, projectId: true, device: true },
      orderBy: { createdAt: 'asc' },
    }),
    db.contactMessage.count(),
    db.resumeFile.aggregate({ _sum: { downloads: true } }),
    db.project.count(),
  ]);

  const views = events.filter((e) => e.type === 'page_view');
  const uniqueSessions = new Set(views.map((e) => e.sessionId).filter(Boolean));

  // daily series
  const series: { date: string; views: number; projects: number }[] = [];
  for (let i = 0; i < days; i++) {
    const day = new Date(since.getTime() + i * 24 * 60 * 60 * 1000);
    const key = day.toISOString().slice(0, 10);
    series.push({ date: key, views: 0, projects: 0 });
  }
  const index = new Map(series.map((s, i) => [s.date, i]));
  for (const e of events) {
    const i = index.get(e.createdAt.toISOString().slice(0, 10));
    if (i === undefined) continue;
    if (e.type === 'page_view') series[i]!.views += 1;
    if (e.type === 'project_view') series[i]!.projects += 1;
  }

  const referrers = countBy(events.map((e) => e.referrer || 'direct')).slice(0, 8);
  const topPaths = countBy(views.map((e) => e.path || '/')).slice(0, 6);
  const devices = countBy(events.map((e) => e.device || 'unknown'));

  const projectViews = await db.project.findMany({
    select: { id: true, title: true, slug: true, viewCount: true },
    orderBy: { viewCount: 'desc' },
    take: 6,
  });

  const contactSubmits = events.filter((e) => e.type === 'contact_submit').length;

  return {
    days,
    since,
    totalViews: views.length,
    uniqueVisitors: uniqueSessions.size,
    projectViews: events.filter((e) => e.type === 'project_view').length,
    resumeDownloads: resumeDownloads._sum.downloads ?? 0,
    messages,
    totalProjects,
    conversionRate: views.length ? Math.round((contactSubmits / Math.max(uniqueSessions.size, 1)) * 1000) / 10 : 0,
    series,
    referrers,
    topPaths,
    devices,
    topProjects: projectViews,
  };
}

function countBy(values: string[]) {
  const map = new Map<string, number>();
  for (const v of values) map.set(v, (map.get(v) ?? 0) + 1);
  return [...map.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}
