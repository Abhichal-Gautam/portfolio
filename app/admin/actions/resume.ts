'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { requireAdmin, text, bool, type ActionState } from '@/lib/admin';
import { logAudit } from '@/lib/auth';
import { saveFile, validateUpload, deleteStoredFile } from '@/lib/storage';

export async function uploadResumeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireAdmin();
  const file = formData.get('file');
  const label = text(formData, 'label').slice(0, 80) || 'Resume';
  const publish = bool(formData, 'publish');

  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: 'Choose a PDF file to upload.', fieldErrors: { file: 'A file is required.' } };
  }

  try {
    const validated = await validateUpload(file, ['pdf']);
    const stored = await saveFile('resumes', validated, label);

    const previousMax = await db.resumeFile.aggregate({ _max: { version: true } });
    const version = (previousMax._max.version ?? 0) + 1;

    if (publish) await db.resumeFile.updateMany({ data: { isActive: false } });

    const created = await db.resumeFile.create({
      data: {
        label,
        fileName: file.name.replace(/[^\w.\- ]/g, '_').slice(0, 120),
        storedPath: stored.storedPath,
        mimeType: stored.mime,
        sizeBytes: stored.size,
        checksum: stored.checksum,
        version,
        isActive: publish,
      },
    });

    await logAudit(session.adminId, 'upload', 'resume', created.id);
    revalidatePath('/admin/resume');
    revalidatePath('/resume');
    revalidatePath('/');
    return {
      ok: true,
      message: publish ? `Uploaded v${version} and published it as the live resume.` : `Uploaded v${version} (kept private).`,
    };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Upload failed.' };
  }
}

export async function activateResumeAction(formData: FormData) {
  const session = await requireAdmin();
  const id = text(formData, 'id');
  if (!id) return;
  await db.resumeFile.updateMany({ data: { isActive: false } });
  await db.resumeFile.update({ where: { id }, data: { isActive: true } });
  await logAudit(session.adminId, 'publish', 'resume', id);
  revalidatePath('/admin/resume');
  revalidatePath('/resume');
  revalidatePath('/');
}

export async function deleteResumeAction(formData: FormData) {
  const session = await requireAdmin();
  const id = text(formData, 'id');
  if (!id) return;
  const record = await db.resumeFile.findUnique({ where: { id } });
  if (!record) return;
  if (record.isActive) return; // never leave the site pointing at a deleted file silently

  await deleteStoredFile(record.storedPath);
  await db.resumeFile.delete({ where: { id } });
  await logAudit(session.adminId, 'delete', 'resume', id);
  revalidatePath('/admin/resume');
}
