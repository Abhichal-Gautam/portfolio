import type { Metadata } from 'next';

/**
 * Thin outer layout for everything under /admin.
 * Deliberately does NOT check authentication: the sign-in page lives in this
 * segment, and guarding it here would create a redirect loop. The authenticated
 * shell lives in app/admin/(dashboard)/layout.tsx.
 */
export const metadata: Metadata = {
  title: { default: 'Admin', template: '%s · Admin' },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
