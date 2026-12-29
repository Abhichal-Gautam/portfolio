import { NextResponse, type NextRequest } from 'next/server';
import { readStoredFile, MIME_BY_EXT } from '@/lib/storage';

/**
 * Serves admin-uploaded media from ./storage with strict path-traversal protection.
 * Uploaded files are never executed or interpreted; only known image/pdf types are served.
 */
export async function GET(_request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await context.params;
  const relative = segments.join('/');

  if (!/^(resumes|projects|certs|profile)\/[A-Za-z0-9._-]+$/.test(relative)) {
    return new NextResponse('Not found', { status: 404 });
  }

  const ext = relative.split('.').pop()?.toLowerCase() ?? '';
  const type = MIME_BY_EXT[ext];
  if (!type) return new NextResponse('Unsupported media type', { status: 415 });

  const file = await readStoredFile(relative);
  if (!file) return new NextResponse('Not found', { status: 404 });

  return new NextResponse(new Uint8Array(file.buffer), {
    headers: {
      'Content-Type': type,
      'Content-Length': String(file.size),
      'Content-Disposition': 'inline',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    },
  });
}
