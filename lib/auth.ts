import 'server-only';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';

export const SESSION_COOKIE = 'pf_session';
const SESSION_TTL_DAYS = 7;

export type AdminSession = { id: string; adminId: string; email: string; name: string; role: string };

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export { passwordIssues } from '@/lib/auth-policy';

export async function createSession(adminId: string) {
  const token = randomBytes(32).toString('base64url');
  const hdrs = await headers();
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.session.create({
    data: {
      id: hashToken(token),
      adminId,
      expiresAt,
      userAgent: (hdrs.get('user-agent') ?? '').slice(0, 250),
      ip: clientIpFrom(hdrs),
    },
  });
  // opportunistically clear expired sessions
  await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  });
  await db.adminUser.update({ where: { id: adminId }, data: { lastLoginAt: new Date() } });
  return token;
}

export function clientIpFrom(hdrs: Headers): string {
  const fwd = hdrs.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0]!.trim().slice(0, 60);
  return (hdrs.get('x-real-ip') ?? '').slice(0, 60);
}

export async function getSession(): Promise<AdminSession | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await db.session.findUnique({
    where: { id: hashToken(token) },
    include: { admin: true },
  });
  if (!session || session.expiresAt < new Date() || !session.admin.isActive) {
    if (session) await db.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }
  return {
    id: session.id,
    adminId: session.admin.id,
    email: session.admin.email,
    name: session.admin.name,
    role: session.admin.role,
  };
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: hashToken(token) } });
  jar.delete(SESSION_COOKIE);
}

/** Constant-time-ish comparison helper for CSRF tokens. */
export function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

/**
 * Reject cross-origin API mutations (defence-in-depth alongside SameSite=Lax cookies).
 */
export async function assertSameOrigin(): Promise<boolean> {
  const hdrs = await headers();
  const origin = hdrs.get('origin');
  if (!origin) return true; // same-origin navigations / curl without Origin
  const host = hdrs.get('host');
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function logAudit(adminId: string | null, action: string, entity: string, entityId?: string) {
  const hdrs = await headers();
  await db.auditLog
    .create({ data: { adminId, action, entity, entityId: entityId ?? null, ip: clientIpFrom(hdrs) } })
    .catch(() => {});
}
