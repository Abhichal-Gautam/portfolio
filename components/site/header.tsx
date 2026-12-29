'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { Logo } from '@/components/ui/logo';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { cn } from '@/lib/utils';

export function Header({
  nav,
  siteName,
  allowTheme,
  allowAccent,
  accent,
}: {
  nav: { label: string; href: string; enabled: boolean }[];
  siteName: string;
  allowTheme: boolean;
  allowAccent: boolean;
  accent: string;
}) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const items = nav.filter((item) => item.enabled);

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full transition-all duration-300',
        scrolled ? 'border-b backdrop-blur-xl' : 'border-b border-transparent',
      )}
      style={{ background: scrolled ? 'rgb(var(--bg) / 0.82)' : 'transparent' }}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2 focus:text-sm"
      >
        Skip to content
      </a>
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label={`${siteName} — home`} className="rounded-lg">
          <Logo label={siteName} />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {items.map((item) => (
            <Link
              key={item.href + item.label}
              href={item.href}
              className="link-underline rounded-lg px-3 py-2 text-[13.5px] font-medium text-muted transition-colors hover:text-[rgb(var(--text))]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <ThemeToggle allowTheme={allowTheme} allowAccent={allowAccent} defaultAccent={accent} />
          <Link href="/#contact" className="btn btn-primary hidden !min-h-9 !px-4 !py-2 !text-[13px] sm:inline-flex">
            Let&apos;s talk <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="grid h-9 w-9 place-items-center rounded-full border lg:hidden"
            style={{ borderColor: 'rgb(var(--line))' }}
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-nav" className="border-t bg-[rgb(var(--bg))] lg:hidden">
          <nav aria-label="Mobile" className="container-page flex flex-col py-3">
            {items.map((item) => (
              <Link
                key={item.href + item.label}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between border-b py-3.5 text-[15px] font-medium"
                style={{ borderColor: 'rgb(var(--line))' }}
              >
                {item.label}
                <ArrowUpRight className="h-4 w-4 text-muted" />
              </Link>
            ))}
            <Link href="/#contact" onClick={() => setOpen(false)} className="btn btn-primary mt-4 w-full">
              Let&apos;s talk
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
