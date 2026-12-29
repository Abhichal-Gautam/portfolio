import type { Metadata } from 'next';
import { AdminShell } from '@/components/admin/shell';
import { requireAdmin } from '@/lib/admin';
import { db } from '@/lib/db';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  const [unread, settings] = await Promise.all([
    db.contactMessage.count({ where: { status: 'NEW' } }),
    getSettings(),
  ]);

  return (
    <AdminShell
      adminName={session.name}
      adminEmail={session.email}
      unreadMessages={unread}
      siteName={settings.siteName}
    >
      {children}
    </AdminShell>
  );
}
