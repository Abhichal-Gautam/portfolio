'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { requireAdmin, text, type ActionState } from '@/lib/admin';
import { logAudit } from '@/lib/auth';
import { saveFile, validateUpload, deleteStoredFile, toStoredPath } from '@/lib/storage';

/**
 * Only files this app created may be replaced/removed — never an arbitrary URL that
 * was pasted into a field. Covers both drivers: /api/media/* on disk, Blob URLs in prod.
 */
function isManagedAsset(url: string): boolean {
  if (!url) return false;
  return url.startsWith('/api/media/') || /\.public\.blob\.vercel-storage\.com\//.test(url);
}

async function handleImage(formData: FormData, bucket: 'projects' | 'profile' | 'certs', baseName: string) {
  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) throw new Error('Choose an image file (PNG, JPG or WEBP).');
  const validated = await validateUpload(file, ['image']);
  return saveFile(bucket, validated, baseName);
}

export async function uploadProjectCoverAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const projectId = text(formData, 'projectId');
  if (!projectId) return { ok: false, message: 'Missing project.' };

  try {
    const project = await db.project.findUnique({ where: { id: projectId } });
    if (!project) return { ok: false, message: 'Project not found.' };

    const stored = await handleImage(formData, 'projects', project.slug);
    if (isManagedAsset(project.coverImage)) {
      await deleteStoredFile(toStoredPath(project.coverImage));
    }
    await db.project.update({ where: { id: projectId }, data: { coverImage: stored.url } });
    revalidatePath(`/admin/projects/${projectId}`);
    revalidatePath(`/projects/${project.slug}`);
    revalidatePath('/projects');
    revalidatePath('/');
    return { ok: true, message: 'Cover image updated.' };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Upload failed.' };
  }
}

export async function uploadProjectGalleryAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const projectId = text(formData, 'projectId');
  if (!projectId) return { ok: false, message: 'Missing project.' };

  try {
    const project = await db.project.findUnique({ where: { id: projectId }, include: { images: true } });
    if (!project) return { ok: false, message: 'Project not found.' };

    const stored = await handleImage(formData, 'projects', project.slug);
    await db.projectImage.create({
      data: {
        projectId,
        url: stored.url,
        alt: text(formData, 'alt').slice(0, 160),
        caption: text(formData, 'caption').slice(0, 200),
        sortOrder: project.images.length,
      },
    });
    revalidatePath(`/admin/projects/${projectId}`);
    revalidatePath(`/projects/${project.slug}`);
    return { ok: true, message: 'Screenshot added.' };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Upload failed.' };
  }
}

export async function uploadProfilePhotoAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const profile = await db.profile.findUnique({ where: { id: 'main' } });
    const stored = await handleImage(formData, 'profile', 'portrait');
    if (profile?.photoUrl && isManagedAsset(profile.photoUrl)) {
      await deleteStoredFile(toStoredPath(profile.photoUrl));
    }
    await db.profile.upsert({
      where: { id: 'main' },
      update: { photoUrl: stored.url },
      create: {
        id: 'main',
        fullName: 'Abhichal Gautam',
        headline: '',
        subheadline: '',
        intro: '',
        aboutIntro: '',
        aboutJourney: '',
        philosophy: '',
        location: '',
        email: '',
        photoUrl: stored.url,
      },
    });
    revalidatePath('/admin/profile');
    revalidatePath('/');
    return { ok: true, message: 'Portrait updated.' };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Upload failed.' };
  }
}

export async function uploadCertImageAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = text(formData, 'id');
  if (!id) return { ok: false, message: 'Missing certification.' };
  try {
    const cert = await db.certification.findUnique({ where: { id } });
    if (!cert) return { ok: false, message: 'Certification not found.' };
    const stored = await handleImage(formData, 'certs', 'certificate');
    if (isManagedAsset(cert.imageUrl)) {
      await deleteStoredFile(toStoredPath(cert.imageUrl));
    }
    await db.certification.update({ where: { id }, data: { imageUrl: stored.url } });
    revalidatePath('/admin/certifications');
    revalidatePath('/');
    return { ok: true, message: 'Certificate image updated.' };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Upload failed.' };
  }
}
