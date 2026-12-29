#!/usr/bin/env node
/**
 * One-time migration: move admin-uploaded files from ./storage into Vercel Blob
 * and rewrite every database reference to the new public URL.
 *
 * Usage (locally, with production env vars present):
 *   node --env-file=.env.deploy scripts/push-assets-to-blob.mjs --dry
 *   node --env-file=.env.deploy scripts/push-assets-to-blob.mjs
 *
 * Requires: BLOB_READ_WRITE_TOKEN, DATABASE_URL (the PostgreSQL/Neon database).
 * Safe to re-run: files already uploaded are not re-uploaded, and DB rows that
 * already hold an https URL are left alone.
 */
import { PrismaClient } from '@prisma/client';
import { put } from '@vercel/blob';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const DRY = process.argv.includes('--dry');
const BUCKETS = ['resumes', 'projects', 'certs', 'profile'];
const ROOT = 'storage';

const MIME = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

const token = process.env.BLOB_READ_WRITE_TOKEN;
if (!token) {
  console.error('✖ BLOB_READ_WRITE_TOKEN is not set. Create a Blob store on Vercel and read the token from its settings.');
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error('✖ DATABASE_URL is not set. Point it at your Neon database first.');
  process.exit(1);
}

const db = new PrismaClient();
const mapping = new Map(); // "bucket/name" -> blob url
let uploaded = 0;
let skipped = 0;

/* ── 1. upload ─────────────────────────────────────────────────────── */
for (const bucket of BUCKETS) {
  const dir = join(ROOT, bucket);
  let names = [];
  try {
    names = readdirSync(dir).filter((n) => !n.startsWith('.'));
  } catch {
    continue; // bucket never used
  }

  for (const name of names) {
    const abs = join(dir, name);
    if (!statSync(abs).isFile()) continue;

    const ext = name.split('.').pop()?.toLowerCase() ?? '';
    const contentType = MIME[ext];
    if (!contentType) {
      console.log(`  skip  ${bucket}/${name} (unsupported type)`);
      skipped++;
      continue;
    }

    const key = `${bucket}/${name}`;
    if (DRY) {
      console.log(`  would upload  ${key}  (${Math.round(statSync(abs).size / 1024)} KB)`);
      mapping.set(key, `https://dry-run.public.blob.vercel-storage.com/${key}`);
      continue;
    }

    const blob = await put(key, readFileSync(abs), {
      access: 'public',
      contentType,
      token,
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    mapping.set(key, blob.url);
    uploaded++;
    console.log(`  ✓ ${key} → ${blob.url}`);
  }
}

/* ── 2. rewrite database references ────────────────────────────────── */
const toBlob = (value) => {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return null; // already remote
  const key = value.startsWith('/api/media/') ? value.slice('/api/media/'.length) : value;
  return mapping.get(key) ?? null;
};

let rewritten = 0;
const apply = async (label, current, write) => {
  const next = toBlob(current);
  if (!next) return;
  rewritten++;
  console.log(`  ${DRY ? 'would rewrite' : 'rewrote'} ${label} → ${next}`);
  if (!DRY) await write(next);
};

for (const row of await db.resumeFile.findMany()) {
  await apply(`resume ${row.fileName} (v${row.version})`, row.storedPath, (url) =>
    db.resumeFile.update({ where: { id: row.id }, data: { storedPath: url } }),
  );
}

const profile = await db.profile.findUnique({ where: { id: 'main' } });
if (profile) {
  await apply('profile photo', profile.photoUrl, (url) =>
    db.profile.update({ where: { id: 'main' }, data: { photoUrl: url } }),
  );
}

for (const project of await db.project.findMany()) {
  await apply(`project ${project.slug} cover`, project.coverImage, (url) =>
    db.project.update({ where: { id: project.id }, data: { coverImage: url } }),
  );
}

for (const image of await db.projectImage.findMany()) {
  await apply(`project image ${image.id}`, image.url, (url) =>
    db.projectImage.update({ where: { id: image.id }, data: { url } }),
  );
}

for (const cert of await db.certification.findMany()) {
  await apply(`certificate ${cert.title}`, cert.imageUrl, (url) =>
    db.certification.update({ where: { id: cert.id }, data: { imageUrl: url } }),
  );
}

/* ── 3. a fresh database has no resume row — create one ─────────────── */
/**
 * The PDF lives outside the repo (storage/ is gitignored), so a freshly seeded
 * production database has no ResumeFile and every download link falls back to the
 * "not published yet" state. If a PDF was uploaded above, publish it as v1 here.
 */
const existingResume = await db.resumeFile.findFirst({ where: { isActive: true } });
if (!existingResume) {
  /**
   * Several PDFs may sit in storage/resumes (every version the admin ever uploaded).
   * Publish the newest one — or an explicit RESUME_FILE=... if the owner wants another.
   */
  const pdfEntries = [...mapping.entries()]
    .filter(([key]) => key.startsWith('resumes/') && key.toLowerCase().endsWith('.pdf'))
    .sort((a, b) => statSync(join(ROOT, b[0])).mtimeMs - statSync(join(ROOT, a[0])).mtimeMs);
  const wanted = process.env.RESUME_FILE;
  const pdfEntry = wanted ? pdfEntries.find(([key]) => key.includes(wanted)) : pdfEntries[0];
  if (pdfEntry) console.log(`  (resume source: ${pdfEntry[0]} — newest of ${pdfEntries.length})`);
  if (!pdfEntry) {
    console.log('\n  ! No resume PDF found in storage/resumes — upload one at /admin/resume after deploying.');
  } else {
    const [key, url] = pdfEntry;
    const bytes = readFileSync(join(ROOT, key));
    const data = {
      label: 'Resume — Pre-Sales Associate · Data Analytics & BI',
      fileName: 'Abhichal_Gautam_Resume.pdf',
      storedPath: url,
      mimeType: 'application/pdf',
      sizeBytes: bytes.byteLength,
      checksum: createHash('sha256').update(bytes).digest('hex').slice(0, 24),
      version: 1,
      isActive: true,
    };
    console.log(`  ${DRY ? 'would publish' : 'published'} resume v1 → ${url}`);
    if (!DRY) await db.resumeFile.create({ data });
    rewritten++;
  }
}

/* ── 4. report ─────────────────────────────────────────────────────── */
console.log('\n─────────────────────────────────────────────');
console.log(`${DRY ? 'DRY RUN — nothing was written.' : 'Done.'}`);
console.log(`files uploaded : ${uploaded}`);
console.log(`files skipped  : ${skipped}`);
console.log(`db rows updated: ${rewritten}`);
console.log(`blob urls      : ${mapping.size}`);
console.log('\nNext: set STORAGE_DRIVER implicitly by keeping BLOB_READ_WRITE_TOKEN in Vercel env vars,');
console.log('then redeploy. Uploads from /admin will go straight to Blob from then on.');

await db.$disconnect();
