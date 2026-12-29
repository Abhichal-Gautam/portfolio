import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowUpRight,
  Eye,
  FileDown,
  FolderKanban,
  Mail,
  MousePointerClick,
  TrendingUp,
  Users,
  AlertTriangle,
} from 'lucide-react';
import { db } from '@/lib/db';
import { getAnalyticsSummary } from '@/lib/analytics';
import { AdminPageHeader } from '@/components/admin/shell';
import { BarSeries, Sparkline } from '@/components/ui/charts';
import { StatusBadge } from '@/components/ui/status-badge';
import { formatDateTime } from '@/lib/utils';
import { getActiveResume } from '@/lib/content';

export const metadata: Metadata = { title: 'Overview' };
export const dynamic = 'force-dynamic';

export default async function AdminOverview() {
  const [summary, unread, recentMessages, recentAudit, draftProjects, resume, activity] = await Promise.all([
    getAnalyticsSummary(30),
    db.contactMessage.count({ where: { status: 'NEW' } }),
    db.contactMessage.findMany({ orderBy: { createdAt: 'desc' }, take: 4 }),
    db.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 6, include: { admin: { select: { name: true } } } }),
    db.project.count({ where: { status: 'DRAFT' } }),
    getActiveResume(),
    db.analyticsEvent.findMany({ orderBy: { createdAt: 'desc' }, take: 8, select: { type: true, path: true, createdAt: true, referrer: true } }),
  ]);

  const cards = [
    { label: 'Page views', value: summary.totalViews, icon: Eye, period: `last ${summary.days}d`, accent: true },
    { label: 'Unique visitors', value: summary.uniqueVisitors, icon: Users, period: `last ${summary.days}d` },
    { label: 'Project views', value: summary.projectViews, icon: MousePointerClick, period: `last ${summary.days}d` },
    { label: 'Resume downloads', value: summary.resumeDownloads, icon: FileDown, period: 'all time' },
    { label: 'Messages', value: summary.messages, icon: Mail, period: `${unread} unread` },
    { label: 'Projects', value: summary.totalProjects, icon: FolderKanban, period: `${draftProjects} draft` },
  ];

  const checklist = [
    { done: Boolean(resume), label: 'Upload and publish a resume PDF', href: '/admin/resume' },
    { done: summary.totalProjects > 0, label: 'Publish at least one project case study', href: '/admin/projects' },
    {
      done: Boolean((await db.experience.findFirst({ where: { summary: { not: '' } } }))),
      label: 'Add verified internship responsibilities',
      href: '/admin/experience',
    },
    {
      done: Boolean((await db.profile.findUnique({ where: { id: 'main' }, select: { githubUrl: true } }))?.githubUrl),
      label: 'Add a GitHub profile URL to the social links',
      href: '/admin/profile',
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Overview"
        description="Traffic, engagement and content health for the last 30 days. Visitor data is first-party only."
        action={
          <Link href="/" target="_blank" className="btn btn-ghost !min-h-9 !px-3 !py-1.5 !text-[12.5px]">
            View site <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">{card.label}</p>
                  <p className="mt-2 text-[26px] font-semibold leading-none tracking-tight" style={card.accent ? { color: 'rgb(var(--accent))' } : undefined}>
                    {card.value.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-1.5 font-mono text-[10.5px] text-muted">{card.period}</p>
                </div>
                <Icon className="h-4 w-4 text-muted" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="card p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[14px] font-semibold">Traffic trend</h2>
              <p className="font-mono text-[10.5px] text-muted">daily page views · last {summary.days} days</p>
            </div>
            <TrendingUp className="h-4 w-4" style={{ color: 'rgb(var(--accent))' }} />
          </div>
          <div className="mt-4">
            <BarSeries data={summary.series.map((d) => ({ date: d.date, value: d.views }))} height={96} label="Daily page views" />
            {summary.totalViews === 0 && (
              <p className="mt-2 rounded-lg border border-dashed px-3 py-2 text-[11.5px] text-muted" style={{ borderColor: 'rgb(var(--line))' }}>
                No page views recorded in this period yet. Open the public site to start collecting first-party analytics.
              </p>
            )}
          </div>
          <div className="mt-3 flex justify-between font-mono text-[10px] text-muted">
            <span>{summary.series[0]?.date}</span>
            <span>{summary.series.at(-1)?.date}</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t pt-3" style={{ borderColor: 'rgb(var(--line))' }}>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Contact conversion</p>
              <p className="mt-1 text-[15px] font-semibold">{summary.conversionRate}%</p>
              <p className="text-[11px] text-muted">visits → messages</p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Sparkline</p>
              <Sparkline data={summary.series.map((d) => d.views)} height={30} label="Page view sparkline" />
            </div>
          </div>
        </div>

        <div className="card p-4">
          <h2 className="text-[14px] font-semibold">Most viewed projects</h2>
          <ul className="mt-3 space-y-2">
            {summary.topProjects.map((project) => (
              <li key={project.id} className="flex items-center justify-between gap-3 border-b pb-2 text-[13px]" style={{ borderColor: 'rgb(var(--line))' }}>
                <Link href={`/admin/projects/${project.id}`} className="truncate hover:text-[rgb(var(--accent))]">
                  {project.title}
                </Link>
                <span className="shrink-0 font-mono text-[11px] text-muted">{project.viewCount}</span>
              </li>
            ))}
            {summary.topProjects.length === 0 && <li className="text-[13px] text-muted">No projects yet.</li>}
          </ul>

          <h2 className="mt-5 text-[14px] font-semibold">Referrers</h2>
          <ul className="mt-2 space-y-1.5">
            {summary.referrers.slice(0, 4).map((ref) => (
              <li key={ref.label} className="flex items-center justify-between text-[12.5px]">
                <span className="truncate text-muted">{ref.label}</span>
                <span className="font-mono text-[11px]">{ref.count}</span>
              </li>
            ))}
            {summary.referrers.length === 0 && <li className="text-[12.5px] text-muted">No referrer data yet.</li>}
          </ul>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card p-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold">Recent messages</h2>
            <Link href="/admin/messages" className="font-mono text-[10.5px] uppercase tracking-wider" style={{ color: 'rgb(var(--accent))' }}>
              Open inbox
            </Link>
          </div>
          <ul className="mt-3 divide-y" style={{ borderColor: 'rgb(var(--line))' }}>
            {recentMessages.map((message) => (
              <li key={message.id} className="flex items-start justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{message.subject}</p>
                  <p className="truncate text-[11.5px] text-muted">
                    {message.name} · {message.email} · {formatDateTime(message.createdAt)}
                  </p>
                </div>
                <StatusBadge tone={message.status === 'NEW' ? 'accent' : 'neutral'}>{message.status}</StatusBadge>
              </li>
            ))}
            {recentMessages.length === 0 && <li className="py-3 text-[13px] text-muted">No messages yet.</li>}
          </ul>
        </div>

        <div className="card p-4">
          <h2 className="text-[14px] font-semibold">Content checklist</h2>
          <ul className="mt-3 space-y-2.5">
            {checklist.map((item) => (
              <li key={item.label} className="flex items-start gap-2 text-[12.5px]">
                {item.done ? (
                  <span className="mt-0.5 h-4 w-4 shrink-0 rounded-full text-center text-[10px] leading-4" style={{ background: 'rgb(var(--accent) / 0.16)', color: 'rgb(var(--accent))' }}>
                    ✓
                  </span>
                ) : (
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                )}
                <Link href={item.href} className={item.done ? 'text-muted line-through' : 'hover:text-[rgb(var(--accent))]'}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          {draftProjects > 0 && (
            <p className="mt-3 rounded-lg border px-2.5 py-2 text-[11.5px] text-amber-500" style={{ borderColor: 'rgb(245 158 11 / 0.3)' }}>
              {draftProjects} project{draftProjects > 1 ? 's' : ''} still in draft — not visible publicly.
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card p-4">
          <h2 className="text-[14px] font-semibold">Recent activity feed</h2>
          <ul className="mt-3 space-y-2 font-mono text-[11.5px] text-muted">
            {activity.map((event, i) => (
              <li key={`${event.createdAt.toISOString()}-${i}`} className="flex items-center justify-between gap-3">
                <span className="truncate">
                  <span style={{ color: 'rgb(var(--accent))' }}>{event.type}</span> {event.path}
                </span>
                <span className="shrink-0">{formatDateTime(event.createdAt)}</span>
              </li>
            ))}
            {activity.length === 0 && <li>No visitor events recorded yet.</li>}
          </ul>
        </div>

        <div className="card p-4">
          <h2 className="text-[14px] font-semibold">Admin audit log</h2>
          <ul className="mt-3 space-y-2 font-mono text-[11.5px] text-muted">
            {recentAudit.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-3">
                <span className="truncate">
                  {entry.action} · {entry.entity}
                </span>
                <span className="shrink-0">{formatDateTime(entry.createdAt)}</span>
              </li>
            ))}
            {recentAudit.length === 0 && <li>No admin actions logged yet.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
