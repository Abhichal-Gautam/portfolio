import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { LoginForm } from '@/components/admin/login-form';
import { getSettings } from '@/lib/settings';

export const metadata: Metadata = {
  title: 'Admin sign in',
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  const settings = await getSettings();

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between border-r p-10 lg:flex" style={{ borderColor: 'rgb(var(--line))' }}>
        <div aria-hidden="true" className="grid-bg absolute inset-0 opacity-70" />
        <div aria-hidden="true" className="glow-orb absolute -left-16 top-1/3 h-72 w-72" />
        <Link href="/" className="relative inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted transition-colors hover:text-[rgb(var(--accent))]">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to site
        </Link>
        <div className="relative max-w-sm">
          <h1 className="text-h2 font-semibold">
            {settings.siteName}
            <br />
            <span className="text-muted">control room</span>
          </h1>
          <p className="mt-4 text-[14px] leading-relaxed text-muted">
            Content, projects, messages, resume versions and visitor analytics — all behind a session-authenticated
            door. Nothing here is public.
          </p>
          <div className="mt-6 flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">
            <ShieldCheck className="h-3.5 w-3.5" style={{ color: 'rgb(var(--accent))' }} />
            bcrypt · httpOnly session cookies · rate limited
          </div>
        </div>
        <p className="relative font-mono text-[10px] uppercase tracking-[0.16em] text-muted">/admin</p>
      </div>

      <div className="flex items-center justify-center px-5 py-16">
        <div className="w-full max-w-sm">
          <p className="eyebrow">Administrator</p>
          <h2 className="mt-2 text-h3 text-[1.6rem] font-semibold">Sign in</h2>
          <p className="mt-2 text-[13.5px] text-muted">Authorised access only. Failed attempts are rate limited.</p>
          <Suspense fallback={<div className="skeleton mt-6 h-64 w-full" />}>
            <LoginForm />
          </Suspense>
          <Link href="/" className="mt-6 inline-flex items-center gap-2 text-[12.5px] text-muted lg:hidden">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to site
          </Link>
        </div>
      </div>
    </main>
  );
}
