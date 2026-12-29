import { NextResponse, type NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { contactSchema, spamScore } from '@/lib/validation';
import { rateLimit } from '@/lib/rate-limit';
import { clientIpFrom, assertSameOrigin } from '@/lib/auth';
import { notifyNewMessage } from '@/lib/mail';
import { trackEvent } from '@/lib/analytics';

export async function POST(request: NextRequest) {
  if (!(await assertSameOrigin())) {
    return NextResponse.json({ ok: false, error: 'Cross-origin request rejected.' }, { status: 403 });
  }

  const ip = clientIpFrom(request.headers);
  // 5 messages / 10 min per IP, escalate to a 30-minute block after abuse.
  const limit = rateLimit(`contact:${ip}`, 5, 10 * 60_000, 30 * 60_000);
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: 'Too many messages from this network. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === 'string' && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return NextResponse.json({ ok: false, error: 'Please check the highlighted fields.', fieldErrors }, { status: 422 });
  }

  const data = parsed.data;

  // Honeypot filled or submitted suspiciously fast → accept silently, store nothing.
  const tooFast = data.startedAt ? Date.now() - data.startedAt < 1500 : false;
  if ((data.company && data.company.length > 0) || tooFast) {
    return NextResponse.json({ ok: true, silent: true });
  }

  const userAgent = request.headers.get('user-agent') ?? '';
  const score = spamScore(data);

  try {
    // Duplicate guard: identical email + subject + message within 10 minutes.
    const duplicate = await db.contactMessage.findFirst({
      where: {
        email: data.email,
        subject: data.subject,
        message: data.message,
        createdAt: { gte: new Date(Date.now() - 10 * 60_000) },
      },
      select: { id: true },
    });
    if (duplicate) return NextResponse.json({ ok: true, duplicate: true });

    const message = await db.contactMessage.create({
      data: {
        name: data.name,
        email: data.email,
        subject: data.subject,
        message: data.message,
        ip: ip.slice(0, 60),
        userAgent: userAgent.slice(0, 250),
        spamFlag: score >= 4,
        status: score >= 4 ? 'ARCHIVED' : 'NEW',
      },
    });

    if (!message.spamFlag) {
      await notifyNewMessage({
        id: message.id,
        name: message.name,
        email: message.email,
        subject: message.subject,
        message: message.message,
      });
    }

    await trackEvent({ type: 'contact_submit', path: '/#contact', userAgent, sessionId: '' }).catch(() => {});
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[contact] failed to store message', error);
    return NextResponse.json(
      { ok: false, error: 'Could not save your message right now. Please email me directly.' },
      { status: 500 },
    );
  }
}
