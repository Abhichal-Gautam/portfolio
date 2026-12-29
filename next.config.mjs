/**
 * Frame embedding
 * ---------------
 * `frame-ancestors` is the supported control (X-Frame-Options is legacy and cannot
 * express a list). The hosted preview panels that render this build inside an iframe
 * live on *.e2b.app / *.arena.ai, so those origins are allowed to frame the site.
 *
 * Harden for a production domain by setting FRAME_ANCESTORS="'self'" in the
 * environment — that also re-enables X-Frame-Options: SAMEORIGIN automatically.
 */
const FRAME_ANCESTORS = process.env.FRAME_ANCESTORS ?? "'self' https://*.e2b.app https://*.arena.ai";
const allowEmbedding = FRAME_ANCESTORS !== "'self'";

/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  // Only sent when nothing but this origin may frame the site; a list of ancestors
  // would be silently ignored / enforced down to SAMEORIGIN by the legacy header.
  ...(allowEmbedding ? [] : [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }]),
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

const isDev = process.env.NODE_ENV !== 'production';
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  `frame-ancestors ${FRAME_ANCESTORS}`,
].join('; ');

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  experimental: { serverActions: { bodySizeLimit: '8mb' } },
  images: {
    formats: ['image/avif', 'image/webp'],
    dangerouslyAllowSVG: false,
    // Admin uploads live in Vercel Blob in production (see lib/storage.ts).
    remotePatterns: [{ protocol: 'https', hostname: '**.public.blob.vercel-storage.com' }],
  },
  async redirects() {
    return [
      // the Amazon case study was renamed when verified details arrived
      { source: '/projects/amazon-sales-report', destination: '/projects/amazon-sales-dashboard', permanent: true },
    ];
  },
  async headers() {
    return [
      { source: '/:path*', headers: [...securityHeaders, { key: 'Content-Security-Policy', value: csp }] },
      { source: '/api/:path*', headers: [{ key: 'Cache-Control', value: 'no-store, max-age=0' }] },
      { source: '/favicon.svg', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
    ];
  },
};
export default nextConfig;
