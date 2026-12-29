import 'server-only';
import { redirect } from 'next/navigation';
import { getSession, type AdminSession } from '@/lib/auth';

export async function requireAdmin(nextPath = '/admin'): Promise<AdminSession> {
  const session = await getSession();
  if (!session) redirect(`/admin/login?next=${encodeURIComponent(nextPath)}`);
  return session;
}

export type ActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
} | null;

export function bool(fd: FormData, key: string) {
  const value = fd.get(key);
  return value === 'on' || value === 'true' || value === '1';
}

export function text(fd: FormData, key: string, fallback = '') {
  const value = fd.get(key);
  return typeof value === 'string' ? value : fallback;
}

export function numberOr(fd: FormData, key: string, fallback = 0) {
  const value = Number(fd.get(key));
  return Number.isFinite(value) ? value : fallback;
}

/** Flatten a ZodError into { field: firstMessage }. */
export function fieldErrorsFrom(issues: { path: (string | number)[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
