'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  LayoutDashboard,
  User,
  Wrench,
  Briefcase,
  GraduationCap,
  FolderKanban,
  Mail,
  FileText,
  Settings,
  BarChart3,
  ExternalLink,
  LogOut,
  Menu,
  X,
  Award,
} from 'lucide-react';
import { logoutAction } from '@/app/admin/actions/auth';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/admin/projects', label: 'Projects', icon: FolderKanban },
  { href: '/admin/skills', label: 'Skills', icon: Wrench },
  { href: '/admin/experience', label: 'Experience', icon: Briefcase },
  { href: '/admin/education', label: 'Education', icon: GraduationCap },
  { href: '/admin/certifications', label: 'Certifications', icon: Award },
  { href: '/admin/messages', label: 'Messages', icon: Mail },
  { href: '/admin/resume', label: 'Resume', icon: FileText },
  { href: '/admin/profile', label: 'Profile & About', icon: User },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminShell({
  children,
  adminName,
  adminEmail,
  unreadMessages,
  siteName,
}: {
  children: React.ReactNode;
  adminName: string;
  adminEmail: string;
  unreadMessages: number;
  siteName: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav aria-label="Admin sections" className="flex flex-col gap-0.5">
      {NAV.map((item) => {
        const active = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors',
              active ? 'font-semibold' : 'text-muted hover:text-[rgb(var(--text))]',
            )}
            style={active ? { background: 'rgb(var(--accent) / 0.12)', color: 'rgb(var(--accent))' } : undefined}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="flex-1">{item.label}</span>
            {item.href === '/admin/messages' && unreadMessages > 0 && (
              <span
                className="rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold"
                style={{ background: 'rgb(var(--accent))', color: 'rgb(var(--accent-ink))' }}
              >
                {unreadMessages}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      {/* desktop sidebar */}
      <aside className="hidden border-r lg:flex lg:h-screen lg:flex-col lg:sticky lg:top-0" style={{ borderColor: 'rgb(var(--line))', background: 'rgb(var(--surface))' }}>
        <div className="border-b px-4 py-4" style={{ borderColor: 'rgb(var(--line))' }}>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">Admin</p>
          <p className="mt-1 truncate text-[14px] font-semibold">{siteName}</p>
        </div>
        <div className="flex-1 overflow-y-auto p-2.5">{nav}</div>
        <div className="border-t p-2.5" style={{ borderColor: 'rgb(var(--line))' }}>
          <Link href="/" target="_blank" className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] text-muted transition-colors hover:text-[rgb(var(--text))]">
            <ExternalLink className="h-3.5 w-3.5" /> View public site
          </Link>
          <div className="mt-2 flex items-center gap-2 rounded-lg px-2.5 py-2">
            <span className="grid h-7 w-7 place-items-center rounded-full font-mono text-[10px] font-bold" style={{ background: 'rgb(var(--accent) / 0.14)', color: 'rgb(var(--accent))' }}>
              {adminName.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-medium">{adminName}</p>
              <p className="truncate font-mono text-[10px] text-muted">{adminEmail}</p>
            </div>
          </div>
          <form action={logoutAction}>
            <button type="submit" className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] text-muted transition-colors hover:text-rose-500">
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* mobile header */}
      <div className="flex items-center justify-between border-b px-4 py-3 lg:hidden" style={{ borderColor: 'rgb(var(--line))' }}>
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Admin</p>
          <p className="text-[13.5px] font-semibold">{siteName}</p>
        </div>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label="Toggle admin menu" className="grid h-9 w-9 place-items-center rounded-lg border" style={{ borderColor: 'rgb(var(--line))' }}>
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {open && (
        <div className="border-b p-2.5 lg:hidden" style={{ borderColor: 'rgb(var(--line))' }}>
          {nav}
          <form action={logoutAction} className="mt-2">
            <button type="submit" className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] text-rose-500">
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </form>
        </div>
      )}

      <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}

export function AdminPageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
