import type { Metadata } from 'next';
import Link from 'next/link';
import { Download, Inbox, Mail, MailOpen, Search, Archive, RotateCcw } from 'lucide-react';
import { db } from '@/lib/db';
import { AdminPageHeader } from '@/components/admin/shell';
import { StatusBadge } from '@/components/ui/status-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { deleteMessageAction, setMessageStatusAction } from '@/app/admin/actions/messages';
import { formatDateTime } from '@/lib/utils';

export const metadata: Metadata = { title: 'Messages' };
export const dynamic = 'force-dynamic';

type Params = { q?: string; status?: string; from?: string; to?: string };

export default async function AdminMessagesPage({ searchParams }: { searchParams: Promise<Params> }) {
  const { q = '', status = 'ALL', from = '', to = '' } = await searchParams;

  const where = {
    ...(status !== 'ALL' ? { status } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q } },
            { email: { contains: q } },
            { subject: { contains: q } },
            { message: { contains: q } },
          ],
        }
      : {}),
    ...(from || to
      ? {
          createdAt: {
            ...(from ? { gte: new Date(`${from}T00:00:00`) } : {}),
            ...(to ? { lte: new Date(`${to}T23:59:59`) } : {}),
          },
        }
      : {}),
  };

  const [messages, counts] = await Promise.all([
    db.contactMessage.findMany({ where, orderBy: { createdAt: 'desc' }, take: 200 }),
    db.contactMessage.groupBy({ by: ['status'], _count: { _all: true } }),
  ]);

  const total = counts.reduce((sum, c) => sum + c._count._all, 0);
  const countFor = (key: string) => (key === 'ALL' ? total : counts.find((c) => c.status === key)?._count._all ?? 0);
  const exportQuery = new URLSearchParams({ ...(q ? { q } : {}), ...(status !== 'ALL' ? { status } : {}), ...(from ? { from } : {}), ...(to ? { to } : {}) });

  const filters = [
    { key: 'ALL', label: 'All' },
    { key: 'NEW', label: 'Unread' },
    { key: 'READ', label: 'Read' },
    { key: 'ARCHIVED', label: 'Archived' },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Messages"
        description={`${total} stored submissions. Search, filter, mark as read, archive, delete or export as CSV.`}
        action={
          <a href={`/admin/messages/export?${exportQuery.toString()}`} className="btn btn-ghost !min-h-9 !px-3 !py-1.5 !text-[12.5px]">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </a>
        }
      />

      <form method="get" className="card flex flex-wrap items-end gap-2.5 p-3">
        <div className="min-w-[200px] flex-1">
          <label className="label" htmlFor="q">Search</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input id="q" name="q" defaultValue={q} className="input !pl-9" placeholder="Name, email, subject or text" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={status} className="select">
            {filters.map((f) => (
              <option key={f.key} value={f.key}>{f.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="from">From</label>
          <input id="from" name="from" type="date" defaultValue={from} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="to">To</label>
          <input id="to" name="to" type="date" defaultValue={to} className="input" />
        </div>
        <button type="submit" className="btn btn-primary !min-h-10 !px-4 !py-2 !text-[13px]">Filter</button>
        <Link href="/admin/messages" className="btn btn-ghost !min-h-10 !px-3 !py-2 !text-[13px]">
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </Link>
      </form>

      <div className="mt-4 space-y-2.5">
        {messages.map((message) => (
          <article
            key={message.id}
            className="card p-4"
            style={message.status === 'NEW' ? { borderColor: 'rgb(var(--accent) / 0.4)' } : undefined}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[14px] font-semibold">{message.subject}</h2>
                  <StatusBadge tone={message.status === 'NEW' ? 'accent' : message.status === 'ARCHIVED' ? 'neutral' : 'success'}>
                    {message.status}
                  </StatusBadge>
                  {message.spamFlag && <StatusBadge tone="danger">flagged</StatusBadge>}
                </div>
                <p className="mt-1 font-mono text-[11px] text-muted">
                  {message.name} · {message.email} · {formatDateTime(message.createdAt)}
                  {!message.notified && ' · email notification not sent'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {message.status !== 'READ' && (
                  <form action={setMessageStatusAction}>
                    <input type="hidden" name="id" value={message.id} />
                    <input type="hidden" name="status" value="READ" />
                    <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12.5px] text-muted hover:bg-elevated">
                      <MailOpen className="h-3.5 w-3.5" /> Mark read
                    </button>
                  </form>
                )}
                {message.status !== 'ARCHIVED' ? (
                  <form action={setMessageStatusAction}>
                    <input type="hidden" name="id" value={message.id} />
                    <input type="hidden" name="status" value="ARCHIVED" />
                    <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12.5px] text-muted hover:bg-elevated">
                      <Archive className="h-3.5 w-3.5" /> Archive
                    </button>
                  </form>
                ) : (
                  <form action={setMessageStatusAction}>
                    <input type="hidden" name="id" value={message.id} />
                    <input type="hidden" name="status" value="NEW" />
                    <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12.5px] text-muted hover:bg-elevated">
                      <Inbox className="h-3.5 w-3.5" /> Restore
                    </button>
                  </form>
                )}
                <form action={deleteMessageAction}>
                  <input type="hidden" name="id" value={message.id} />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12.5px] text-rose-500 hover:bg-rose-500/10"
                  >
                    <Mail className="h-3.5 w-3.5" /> Delete
                  </button>
                </form>
              </div>
            </div>

            <details className="mt-2">
              <summary className="cursor-pointer font-mono text-[10.5px] uppercase tracking-wider text-muted">read message</summary>
              <p className="mt-2 whitespace-pre-line rounded-lg border p-3 text-[13px] leading-relaxed" style={{ borderColor: 'rgb(var(--line))' }}>
                {message.message}
              </p>
              <p className="mt-2 font-mono text-[10.5px] text-muted">
                ip {message.ip || 'unknown'} · {message.userAgent.slice(0, 80) || 'no user agent'}
              </p>
              <a href={`mailto:${message.email}?subject=Re: ${encodeURIComponent(message.subject)}`} className="btn btn-ghost mt-2 !min-h-8 !px-3 !py-1.5 !text-[12px]">
                Reply by email
              </a>
            </details>
          </article>
        ))}

        {messages.length === 0 && (
          <EmptyState
            icon={<Inbox className="h-6 w-6" />}
            title="No messages match these filters"
            description={total === 0 ? 'New contact form submissions will appear here.' : 'Try a different search term or reset the filters.'}
          />
        )}
      </div>

      {messages.length >= 200 && (
        <p className="mt-3 text-[11.5px] text-muted">Showing the newest 200 messages — narrow the date range for older items.</p>
      )}
    </div>
  );
}
