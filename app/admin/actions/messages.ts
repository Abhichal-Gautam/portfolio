'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { requireAdmin, text } from '@/lib/admin';
import { logAudit } from '@/lib/auth';

export async function setMessageStatusAction(formData: FormData) {
  const session = await requireAdmin();
  const id = text(formData, 'id');
  const status = text(formData, 'status');
  if (!id || !['NEW', 'READ', 'ARCHIVED'].includes(status)) return;

  await db.contactMessage.update({
    where: { id },
    data: { status, readAt: status === 'READ' ? new Date() : status === 'NEW' ? null : undefined },
  });
  await logAudit(session.adminId, status === 'ARCHIVED' ? 'archive' : 'update', 'message', id);
  revalidatePath('/admin/messages');
  revalidatePath('/admin');
}

export async function deleteMessageAction(formData: FormData) {
  const session = await requireAdmin();
  const id = text(formData, 'id');
  if (!id) return;
  await db.contactMessage.delete({ where: { id } });
  await logAudit(session.adminId, 'delete', 'message', id);
  revalidatePath('/admin/messages');
  revalidatePath('/admin');
}
