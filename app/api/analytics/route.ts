import { NextResponse, type NextRequest } from 'next/server';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { db } from '@/lib/db';
import { trackEvent, isBot } from '@/lib/analytics';
import { rateLimit } from '@/lib/rate-limit';
import { getSettings } from '@/lib/settings';
import { clientIpFrom } from '@/lib/auth';

const schema = z.object({
  type: z.enum(['page_view', 'project_view']),
  path: z.string().max(300).optional().default('/'),
  projectId: z.string().max(40).optional(),
  referrer: z.string().max(500).optional(),
});

export async function POST(request: NextRequest) {
  const settings = await getSettings();
  if (!settings.analyticsEnabled) return NextResponse.json({ ok: true, skipped: true });

  const ip = clientIpFrom(request.headers);
  const limit = rateLimit(`analytics:${ip}`, 120, 60_000);
  if (!limit.ok) return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429 });

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'invalid_payload' }, { status: 400 });

  const userAgent = request.headers.get('user-agent');
  if (isBot(userAgent)) return NextResponse.json({ ok: true, skipped: 'bot' });

  // First-party visitor id → unique visitors without fingerprinting.
  const jar = request.cookies.get('pf_vid')?.value;
  const sessionId = jar && /^[a-z0-9-]{10,64}$/i.test(jar) ? jar : randomUUID();

  try {
    if (parsed.data.type === 'project_view' && parsed.data.projectId) {
      const project = await db.project.findFirst({
        where: { id: parsed.data.projectId, status: 'PUBLISHED' },
        select: { id: true },
      });
      if (!project) return NextResponse.json({ ok: false, error: 'unknown_project' }, { status: 404 });
      await db.project.update({ where: { id: project.id }, data: { viewCount: { increment: 1 } } });
    }

    await trackEvent({
      type: parsed.data.type,
      path: parsed.data.path,
      projectId: parsed.data.type === 'project_view' ? parsed.data.projectId : null,
      referrer: parsed.data.referrer,
      sessionId,
      userAgent,
    });
  } catch (error) {
    console.error('[analytics]', error);
    return NextResponse.json({ ok: false, error: 'server_error' }, { status: 500 });
  }

  const response = NextResponse.json({ ok: true });
  if (!jar) {
    response.cookies.set('pf_vid', sessionId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 180,
      path: '/',
    });
  }
  return response;
}
