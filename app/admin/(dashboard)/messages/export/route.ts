import { NextResponse, type NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/admin';

/** CSV export of contact messages (admin only). */
export async function GET(request: NextRequest) {
  await requireAdmin('/admin/messages');

  const { searchParams } = request.nextUrl;
  const q = searchParams.get('q') ?? '';
  const status = searchParams.get('status') ?? 'ALL';
  const from = searchParams.get('from') ?? '';
  const to = searchParams.get('to') ?? '';

  const messages = await db.contactMessage.findMany({
    where: {
      ...(status !== 'ALL' ? { status } : {}),
      ...(q ? { OR: [{ name: { contains: q } }, { email: { contains: q } }, { subject: { contains: q } }, { message: { contains: q } }] } : {}),
      ...(from || to
        ? {
            createdAt: {
              ...(from ? { gte: new Date(`${from}T00:00:00`) } : {}),
              ...(to ? { lte: new Date(`${to}T23:59:59`) } : {}),
            },
          }
        : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 5000,
  });

  const escape = (value: string) => `"${value.replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
  const header = ['created_at', 'name', 'email', 'subject', 'message', 'status', 'spam_flag', 'notified'];
  const rows = messages.map((m) =>
    [m.createdAt.toISOString(), m.name, m.email, m.subject, m.message, m.status, String(m.spamFlag), String(m.notified)]
      .map(escape)
      .join(','),
  );

  // Guard against CSV/formula injection when opened in Excel.
  const safe = rows.map((row) => row.replace(/^"([=+\-@])/, '"\'$1'));

  return new NextResponse([header.join(','), ...safe].join('\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="messages-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
