import type { Metadata } from 'next';
import Link from 'next/link';
import { Eye, Users, MousePointerClick, FileDown, Mail, Percent } from 'lucide-react';
import { db } from '@/lib/db';
import { getAnalyticsSummary } from '@/lib/analytics';
import { AdminPageHeader } from '@/components/admin/shell';
import { BarSeries } from '@/components/ui/charts';
import { formatDateTime } from '@/lib/utils';

export const metadata: Metadata = { title: 'Analytics' };
export const dynamic = 'force-dynamic';

export default async function AdminAnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { days: daysParam } = await searchParams;
  const days = [7, 30, 90].includes(Number(daysParam)) ? Number(daysParam) : 30;
  const summary = await getAnalyticsSummary(days);

  const [events, projectEngagement] = await Promise.all([
    db.analyticsEvent.findMany({ orderBy: { createdAt: 'desc' }, take: 40 }),
    db.project.findMany({
      select: { id: true, title: true, slug: true, viewCount: true, status: true, _count: { select: { events: true } } },
      orderBy: { viewCount: 'desc' },
    }),
  ]);

  const kpis = [
    { label: 'Page views', value: summary.totalViews, icon: Eye },
    { label: 'Unique visitors', value: summary.uniqueVisitors, icon: Users },
    { label: 'Project views', value: summary.projectViews, icon: MousePointerClick },
    { label: 'Resume downloads', value: summary.resumeDownloads, icon: FileDown },
    { label: 'Messages', value: summary.messages, icon: Mail },
    { label: 'Conversion rate', value: `${summary.conversionRate}%`, icon: Percent },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Analytics"
        description="First-party only: no third-party scripts, no cross-site tracking. Bots are filtered out at collection time."
        action={
          <div className="flex items-center gap-1 rounded-full border p-0.5" style={{ borderColor: 'rgb(var(--line))' }}>
            {[7, 30, 90].map((range) => (
              <Link
                key={range}
                href={`/admin/analytics?days=${range}`}
                className="rounded-full px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors"
                style={range === days ? { background: 'rgb(var(--accent))', color: 'rgb(var(--accent-ink))' } : { color: 'rgb(var(--muted))' }}
              >
                {range}d
              </Link>
            ))}
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="card p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">{kpi.label}</p>
                  <p className="mt-2 text-[24px] font-semibold leading-none tracking-tight">
                    {typeof kpi.value === 'number' ? kpi.value.toLocaleString('en-IN') : kpi.value}
                  </p>
                </div>
                <Icon className="h-4 w-4 text-muted" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="card mt-4 p-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-[14px] font-semibold">Daily traffic</h2>
            <p className="font-mono text-[10.5px] text-muted">page views vs project views · last {days} days</p>
          </div>
          <div className="flex items-center gap-4 font-mono text-[10px] uppercase tracking-wider text-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm" style={{ background: 'rgb(var(--accent))' }} /> views
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-muted" /> project
            </span>
          </div>
        </div>
        <div className="mt-4 space-y-1">
          <BarSeries data={summary.series.map((d) => ({ date: d.date, value: d.views }))} height={92} label="Page views" />
          <BarSeries data={summary.series.map((d) => ({ date: d.date, value: d.projects }))} height={28} label="Project views" />
        </div>
        <div className="mt-2 flex justify-between font-mono text-[10px] text-muted">
          <span>{summary.series[0]?.date}</span>
          <span>{summary.series.at(-1)?.date}</span>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card p-4">
          <h2 className="text-[14px] font-semibold">Top pages</h2>
          <ul className="mt-3 space-y-1.5 text-[12.5px]">
            {summary.topPaths.map((path) => (
              <li key={path.label} className="flex items-center justify-between gap-2">
                <span className="truncate font-mono text-[11.5px] text-muted">{path.label}</span>
                <span className="font-mono">{path.count}</span>
              </li>
            ))}
            {summary.topPaths.length === 0 && <li className="text-muted">No traffic yet.</li>}
          </ul>
        </div>

        <div className="card p-4">
          <h2 className="text-[14px] font-semibold">Referral sources</h2>
          <ul className="mt-3 space-y-1.5 text-[12.5px]">
            {summary.referrers.map((ref) => (
              <li key={ref.label} className="flex items-center justify-between gap-2">
                <span className="truncate text-muted">{ref.label}</span>
                <span className="font-mono">{ref.count}</span>
              </li>
            ))}
            {summary.referrers.length === 0 && <li className="text-muted">No referral data yet.</li>}
          </ul>
        </div>

        <div className="card p-4">
          <h2 className="text-[14px] font-semibold">Devices</h2>
          <ul className="mt-3 space-y-1.5 text-[12.5px]">
            {summary.devices.map((device) => (
              <li key={device.label} className="flex items-center justify-between gap-2">
                <span className="capitalize text-muted">{device.label}</span>
                <span className="font-mono">{device.count}</span>
              </li>
            ))}
            {summary.devices.length === 0 && <li className="text-muted">No device data yet.</li>}
          </ul>
        </div>
      </div>

      <div className="card mt-4 p-4">
        <h2 className="text-[14px] font-semibold">Project engagement</h2>
        <div className="table-wrap mt-3">
          <table className="data">
            <thead>
              <tr>
                <th>Project</th>
                <th>Status</th>
                <th>Total views</th>
                <th>Events ({days}d)</th>
              </tr>
            </thead>
            <tbody>
              {projectEngagement.map((project) => (
                <tr key={project.id}>
                  <td className="max-w-[240px] truncate">
                    <Link href={`/admin/projects/${project.id}`} className="hover:text-[rgb(var(--accent))]">{project.title}</Link>
                  </td>
                  <td className="font-mono text-[11px] text-muted">{project.status}</td>
                  <td className="font-mono text-[12px]">{project.viewCount}</td>
                  <td className="font-mono text-[12px]">{project._count.events}</td>
                </tr>
              ))}
              {projectEngagement.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-[13px] text-muted">No projects yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card mt-4 p-4">
        <h2 className="text-[14px] font-semibold">Recent events</h2>
        <div className="mt-3 max-h-80 overflow-y-auto">
          <table className="data">
            <thead>
              <tr>
                <th>Type</th>
                <th>Path</th>
                <th>Referrer</th>
                <th>Device</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td className="font-mono text-[11px]" style={{ color: 'rgb(var(--accent))' }}>{event.type}</td>
                  <td className="max-w-[220px] truncate font-mono text-[11px] text-muted">{event.path}</td>
                  <td className="max-w-[140px] truncate font-mono text-[11px] text-muted">{event.referrer}</td>
                  <td className="font-mono text-[11px] text-muted">{event.device}</td>
                  <td className="whitespace-nowrap font-mono text-[11px] text-muted">{formatDateTime(event.createdAt)}</td>
                </tr>
              ))}
              {events.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[13px] text-muted">
                    No events captured yet. Visit the public site to generate some.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
