/**
 * Idempotent seed: admin account, verified profile facts, skills, experience,
 * education, certifications, the three case studies and default site settings.
 *
 * Content policy: nothing here invents dates, metrics, employers or results.
 * All authored copy lives in prisma/content.ts, which records the source of
 * every fact. Fields the owner has not supplied stay empty and render as
 * "pending" rather than as a guess.
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { writeFileSync, existsSync } from 'node:fs';
import {
  PROFILE,
  CATEGORIES,
  EXPERIENCE,
  EDUCATION,
  CERTIFICATIONS,
  PROJECTS,
  LEGACY_EXPERIENCE_ROLES,
  LEGACY_PROJECT_SLUGS,
} from './content';

const db = new PrismaClient();

async function main() {
  // ── Admin ────────────────────────────────────────────────────────────────
  const email = (process.env.ADMIN_EMAIL || 'abhichal501@gmail.com').toLowerCase();
  const existing = await db.adminUser.findUnique({ where: { email } });
  if (!existing) {
    const supplied = process.env.ADMIN_PASSWORD?.trim() ?? '';
    const generated = supplied.length === 0;
    const password = generated ? `Pf-${randomBytes(9).toString('base64url')}9A` : supplied;
    if (password.length < 10) throw new Error('ADMIN_PASSWORD must be at least 10 characters.');

    await db.adminUser.create({
      data: {
        email,
        name: process.env.ADMIN_NAME || 'Abhichal Gautam',
        passwordHash: await bcrypt.hash(password, 12),
        role: 'ADMIN',
        mustChangePw: generated,
      },
    });

    if (generated) {
      const line = [
        '┌──────────────────────────────────────────────────────────────┐',
        '│  ADMIN ACCOUNT CREATED — SAVE THIS NOW, IT IS SHOWN ONCE     │',
        '└──────────────────────────────────────────────────────────────┘',
        `   URL      : /admin/login`,
        `   Email    : ${email}`,
        `   Password : ${password}`,
        '',
        '   Change this password at /admin/settings → "Change password" after first login.',
      ].join('\n');
      console.log(line);
      writeFileSync('ADMIN-CREDENTIALS.txt', `${line}\n`, { mode: 0o600 });
    }
  }

  // ── Profile ──────────────────────────────────────────────────────────────
  await db.profile.upsert({ where: { id: 'main' }, update: {}, create: { ...PROFILE } });

  // ── Skills ───────────────────────────────────────────────────────────────
  for (const [i, category] of CATEGORIES.entries()) {
    const cat = await db.skillCategory.upsert({
      where: { slug: category.slug },
      update: { name: category.name, description: category.description, sortOrder: i },
      create: { name: category.name, slug: category.slug, description: category.description, sortOrder: i },
    });
    for (const [j, skill] of category.skills.entries()) {
      const dup = await db.skill.findFirst({ where: { name: skill, categoryId: cat.id } });
      if (!dup) {
        await db.skill.create({
          data: { name: skill, categoryId: cat.id, sortOrder: j, isVisible: true, proficiency: null, levelLabel: '' },
        });
      }
    }
  }

  // ── Experience ───────────────────────────────────────────────────────────
  // Verified roles: Data Analyst Intern (Jun–Nov 2026) → Pre-Sales Associate (Nov 2026–present).
  for (const legacy of LEGACY_EXPERIENCE_ROLES) {
    await db.experience.deleteMany({ where: { role: legacy } });
  }
  for (const job of EXPERIENCE) {
    const existing = await db.experience.findFirst({ where: { company: job.company, role: job.role } });
    const data = { ...job, highlights: JSON.stringify(job.highlights) };
    if (existing) {
      // keep an admin's edits if they exist, but never leave the row half-seeded
      if (!existing.startDate) await db.experience.update({ where: { id: existing.id }, data });
    } else {
      await db.experience.create({ data });
    }
  }

  // ── Education ────────────────────────────────────────────────────────────
  for (const entry of EDUCATION) {
    const existing = await db.education.findFirst({ where: { degree: entry.degree } });
    if (!existing) await db.education.create({ data: entry });
  }

  // ── Certifications ───────────────────────────────────────────────────────
  for (const cert of CERTIFICATIONS) {
    const existing = await db.certification.findFirst({ where: { title: cert.title } });
    if (existing) {
      // refresh the placeholder issuer text without clobbering a real one
      if (existing.issuer === 'Issuer to be confirmed' && cert.issuer !== existing.issuer) {
        await db.certification.update({ where: { id: existing.id }, data: cert });
      }
    } else {
      await db.certification.create({ data: cert });
    }
  }

  // ── Projects ─────────────────────────────────────────────────────────────
  for (const slug of LEGACY_PROJECT_SLUGS) {
    await db.project.deleteMany({ where: { slug } });
  }
  for (const { images, ...project } of PROJECTS) {
    const existing = await db.project.findUnique({ where: { slug: project.slug } });
    const row = existing
      ? await db.project.update({ where: { id: existing.id }, data: project })
      : await db.project.create({ data: project });
    if (images?.length) {
      await db.projectImage.deleteMany({ where: { projectId: row.id } });
      await db.projectImage.createMany({ data: images.map((image) => ({ ...image, projectId: row.id })) });
    }
  }

  // ── Default settings ─────────────────────────────────────────────────────
  const { DEFAULT_SETTINGS, SETTINGS_KEY } = await import('../lib/settings');
  const exists = await db.siteSetting.findUnique({ where: { key: SETTINGS_KEY } });
  if (!exists) {
    await db.siteSetting.create({ data: { key: SETTINGS_KEY, value: JSON.stringify(DEFAULT_SETTINGS) } });
  }

  console.log('✔ Seed complete');
  if (!existsSync('ADMIN-CREDENTIALS.txt')) {
    console.log('  (admin already existed — credentials unchanged)');
  }
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
