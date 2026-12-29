'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { db } from '@/lib/db';
import {
  createSession,
  destroySession,
  verifyPassword,
  hashPassword,
  passwordIssues,
  getSession,
  logAudit,
  clientIpFrom,
} from '@/lib/auth';
import { loginSchema } from '@/lib/validation';
import { rateLimit } from '@/lib/rate-limit';
import type { ActionState } from '@/lib/admin';
import { fieldErrorsFrom } from '@/lib/admin';

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const hdrs = await headers();
  const ip = clientIpFrom(hdrs) || 'unknown';

  // Brute-force protection: 6 attempts / 10 min, then a 15-minute lockout.
  const limit = rateLimit(`login:${ip}`, 6, 10 * 60_000, 15 * 60_000);
  if (!limit.ok) {
    return { ok: false, message: `Too many attempts. Try again in ${Math.ceil(limit.retryAfter / 60)} minutes.` };
  }

  const parsed = loginSchema.safeParse({
    email: String(formData.get('email') ?? ''),
    password: String(formData.get('password') ?? ''),
  });
  if (!parsed.success) {
    return { ok: false, message: 'Check the highlighted fields.', fieldErrors: fieldErrorsFrom(parsed.error.issues) };
  }

  const admin = await db.adminUser.findUnique({ where: { email: parsed.data.email } });
  // Always run a hash comparison so unknown emails take the same time as known ones.
  const hash = admin?.passwordHash ?? '$2a$12$abcdefghijklmnopqrstuvabcdefghijklmnopqrstuvabcdefghi';
  const valid = await verifyPassword(parsed.data.password, hash).catch(() => false);

  if (!admin || !valid || !admin.isActive) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    return { ok: false, message: 'Email or password is incorrect.' };
  }

  await createSession(admin.id);
  await logAudit(admin.id, 'login', 'admin', admin.id);

  const next = String(formData.get('next') ?? '/admin');
  redirect(next.startsWith('/admin') ? next : '/admin');
}

export async function logoutAction() {
  const session = await getSession();
  if (session) await logAudit(session.adminId, 'logout', 'admin', session.adminId);
  await destroySession();
  redirect('/admin/login');
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await getSession();
  if (!session) return { ok: false, message: 'Session expired — sign in again.' };

  const current = String(formData.get('currentPassword') ?? '');
  const next = String(formData.get('newPassword') ?? '');
  const confirm = String(formData.get('confirmPassword') ?? '');

  if (next !== confirm) return { ok: false, message: 'New passwords do not match.' };
  const issues = passwordIssues(next);
  if (issues.length) return { ok: false, message: `Password needs ${issues.join(', ')}.` };

  const admin = await db.adminUser.findUnique({ where: { id: session.adminId } });
  if (!admin || !(await verifyPassword(current, admin.passwordHash))) {
    return { ok: false, message: 'Current password is incorrect.' };
  }

  await db.adminUser.update({
    where: { id: admin.id },
    data: { passwordHash: await hashPassword(next), mustChangePw: false },
  });
  await db.session.deleteMany({ where: { adminId: admin.id } });
  await createSession(admin.id);
  await logAudit(admin.id, 'password_change', 'admin', admin.id);
  revalidatePath('/admin/settings');
  return { ok: true, message: 'Password updated. All other sessions were signed out.' };
}
