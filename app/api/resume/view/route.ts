import { NextResponse, type NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { readStoredFile } from '@/lib/storage';
import { rateLimit } from '@/lib/rate-limit';
import { clientIpFrom } from '@/lib/auth';

/**
 * Same-origin inline view of the active resume.
 *
 * Why this exists: uploads live on Vercel Blob in production, and a PDF served from
 * the Blob domain cannot be framed by this site (CSP `frame-src 'self'`). Rather than
 * loosening the policy to trust a third-party origin, the file is streamed through our
 * own origin with `Content-Disposition: inline`. Downloads still use /api/resume/download.
 */
export async function GET(request: NextRequest) {
  const ip = clientIpFrom(request.headers);
  const limit = rateLimit(`resume-view:${ip}`, 60, 60_000);
  if (!limit.ok) return new NextResponse('Too many requests — please wait a minute.', { status: 429 });

  const resume = await db.resumeFile.findFirst({ where: { isActive: true }, orderBy: { uploadedAt: 'desc' } });
  if (!resume) return NextResponse.redirect(new URL('/resume?missing=1', request.url));

  const file = await readStoredFile(resume.storedPath);
  if (!file) {
    console.error('[resume] active resume file unreachable:', resume.storedPath);
    return NextResponse.redirect(new URL('/resume?missing=1', request.url));
  }

  return new NextResponse(new Uint8Array(file.buffer), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Length': String(file.size),
      'Content-Disposition': `inline; filename="${resume.fileName.replace(/[^\w.\- ]/g, '_')}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; object-src 'none'",
    },
  });
}
