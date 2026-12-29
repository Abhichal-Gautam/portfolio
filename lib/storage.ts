import 'server-only';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile, unlink, stat } from 'node:fs/promises';
import path from 'node:path';
import { resolveStoragePath as resolveStoragePathIn } from '@/lib/storage-path';

export type Bucket = 'resumes' | 'projects' | 'certs' | 'profile';

const ROOT = path.join(process.cwd(), 'storage');
const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

/**
 * Two storage drivers, chosen by environment — no code change needed:
 *
 *   local  (default)  files on disk under ./storage, served by /api/media/*
 *   blob   (Vercel)   Vercel Blob, files served from *.public.blob.vercel-storage.com
 *
 * `storedPath` is the adapter's own key: a bucket-relative path on disk, or an
 * absolute https URL in blob mode. Call `publicUrl()` whenever you need a src
 * and `deleteStoredFile()` whenever you need to remove — both handle either form.
 */
export const storageDriver: 'blob' | 'local' = process.env.BLOB_READ_WRITE_TOKEN ? 'blob' : 'local';

export const isRemotePath = (storedPath: string) => /^https?:\/\//i.test(storedPath);

/** Public URL for a stored path, whatever the driver. */
export function publicUrl(storedPath: string): string {
  if (!storedPath) return '';
  return isRemotePath(storedPath) ? storedPath : `/api/media/${storedPath}`;
}

/** Strip our own /api/media prefix so a stored URL can be handed back to the adapter. */
export function toStoredPath(urlOrPath: string): string {
  if (!urlOrPath) return '';
  return urlOrPath.startsWith('/api/media/') ? urlOrPath.slice('/api/media/'.length) : urlOrPath;
}

const SIGNATURES: { mime: string; test: (b: Buffer) => boolean; ext: string }[] = [
  { mime: 'application/pdf', test: (b) => b.subarray(0, 5).toString('latin1') === '%PDF-', ext: 'pdf' },
  { mime: 'image/png', test: (b) => b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a', ext: 'png' },
  { mime: 'image/jpeg', test: (b) => b.subarray(0, 3).toString('hex') === 'ffd8ff', ext: 'jpg' },
  {
    mime: 'image/webp',
    test: (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP',
    ext: 'webp',
  },
];

export type ValidatedUpload = { buffer: Buffer; mime: string; ext: string; checksum: string };

/** Validate an upload by magic bytes (never trust the browser-supplied MIME type). */
export async function validateUpload(file: File, allowed: ('pdf' | 'image')[]): Promise<ValidatedUpload> {
  if (file.size === 0) throw new Error('That file is empty.');
  if (file.size > MAX_BYTES) throw new Error('File is larger than the 8 MB limit.');

  const buffer = Buffer.from(await file.arrayBuffer());
  const match = SIGNATURES.find((s) => s.test(buffer));
  if (!match) throw new Error('Unsupported file type. Allowed: PDF, PNG, JPG, WEBP.');

  const kind = match.mime === 'application/pdf' ? 'pdf' : 'image';
  if (!allowed.includes(kind)) throw new Error(`Only ${allowed.join(' / ')} files are allowed here.`);

  return {
    buffer,
    mime: match.mime,
    ext: match.ext,
    checksum: createHash('sha256').update(buffer).digest('hex').slice(0, 24),
  };
}

function buildName(bucket: Bucket, file: ValidatedUpload, baseName?: string) {
  const slug = (baseName ?? 'file').replace(/[^a-z0-9-]/gi, '').slice(0, 40) || 'file';
  return `${bucket}/${Date.now()}-${randomUUID().slice(0, 8)}-${slug}.${file.ext}`;
}

export async function saveFile(bucket: Bucket, file: ValidatedUpload, baseName?: string) {
  const key = buildName(bucket, file, baseName);

  if (storageDriver === 'blob') {
    const { put } = await import('@vercel/blob');
    // 'public' so the browser can load images directly; the random key makes them
    // unguessable, and only validated image/pdf payloads reach this point.
    const blob = await put(key, file.buffer, {
      access: 'public',
      contentType: file.mime,
      token: process.env.BLOB_READ_WRITE_TOKEN,
      addRandomSuffix: false,
    });
    return {
      storedPath: blob.url,
      url: blob.url,
      size: file.buffer.byteLength,
      checksum: file.checksum,
      mime: file.mime,
    };
  }

  const dir = path.join(ROOT, bucket);
  await mkdir(dir, { recursive: true });
  const fileName = key.slice(bucket.length + 1);
  await writeFile(path.join(dir, fileName), file.buffer);
  return {
    storedPath: key,
    url: `/api/media/${key}`,
    size: file.buffer.byteLength,
    checksum: file.checksum,
    mime: file.mime,
  };
}

export function resolveStoragePath(storedPath: string): string | null {
  return resolveStoragePathIn(ROOT, storedPath);
}

export async function readStoredFile(storedPath: string) {
  if (isRemotePath(storedPath)) {
    try {
      const response = await fetch(storedPath, { cache: 'no-store' });
      if (!response.ok) return null;
      const buffer = Buffer.from(await response.arrayBuffer());
      return { buffer, size: buffer.byteLength, mtime: new Date() };
    } catch {
      return null;
    }
  }

  const abs = resolveStoragePath(storedPath);
  if (!abs) return null;
  try {
    const [buffer, info] = await Promise.all([readFile(abs), stat(abs)]);
    return { buffer, size: info.size, mtime: info.mtime };
  } catch {
    return null;
  }
}

export async function deleteStoredFile(storedPath: string) {
  if (!storedPath) return;

  if (isRemotePath(storedPath)) {
    if (storageDriver !== 'blob') return; // never delete remote URLs with the local driver
    try {
      const { del } = await import('@vercel/blob');
      await del(storedPath, { token: process.env.BLOB_READ_WRITE_TOKEN });
    } catch {
      // deleting a blob that is already gone must not break the admin action
    }
    return;
  }

  const abs = resolveStoragePath(storedPath);
  if (!abs) return;
  await unlink(abs).catch(() => {});
}

export const MIME_BY_EXT: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};
