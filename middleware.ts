import { NextResponse, type NextRequest } from 'next/server';

/**
 * Edge guard: fast reject for unauthenticated /admin requests.
 * The real (database-backed) session check happens in app/admin/layout.tsx —
 * middleware only avoids rendering admin shells for obvious drive-by requests.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = request.cookies.has('pf_session');

  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login') && !hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = '/admin/login';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith('/admin/login') && hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = '/admin';
    url.search = '';
    return NextResponse.redirect(url);
  }

  const response = NextResponse.next();
  if (pathname.startsWith('/admin')) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    response.headers.set('Cache-Control', 'no-store, max-age=0');
  }
  return response;
}

export const config = {
  matcher: ['/admin/:path*'],
};
