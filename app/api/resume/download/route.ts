import { NextResponse, type NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { readStoredFile } from '@/lib/storage';
import { rateLimit } from '@/lib/rate-limit';
import { clientIpFrom } from '@/lib/auth';
import { trackEvent } from '@/lib/analytics';

export async function GET(request: NextRequest) {
  const ip = clientIpFrom(request.headers);
  const limit = rateLimit(`resume:${ip}`, 30, 60_000);
  if (!limit.ok) {
    return new NextResponse('Too many downloads — please wait a minute.', { status: 429 });
  }

  const resume = await db.resumeFile.findFirst({ where: { isActive: true }, orderBy: { uploadedAt: 'desc' } });
  if (!resume) {
    return NextResponse.redirect(new URL('/resume?missing=1', request.url));
  }

  const file = await readStoredFile(resume.storedPath);
  if (!file) {
    console.error('[resume] active resume file missing on disk:', resume.storedPath);
    return NextResponse.redirect(new URL('/resume?missing=1', request.url));
  }

  await db.resumeFile.update({ where: { id: resume.id }, data: { downloads: { increment: 1 } } }).catch(() => {});
  await trackEvent({
    type: 'resume_download',
    path: '/api/resume/download',
    userAgent: request.headers.get('user-agent'),
    referrer: request.headers.get('referer') ?? '',
  }).catch(() => {});

  return new NextResponse(new Uint8Array(file.buffer), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Length': String(file.size),
      'Content-Disposition': `attachment; filename="${resume.fileName.replace(/[^\w.\- ]/g, '_')}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
