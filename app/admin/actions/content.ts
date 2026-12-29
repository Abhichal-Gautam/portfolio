'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { requireAdmin, bool, text, numberOr, fieldErrorsFrom, type ActionState } from '@/lib/admin';
import { logAudit } from '@/lib/auth';
import {
  certificationSchema,
  educationSchema,
  experienceSchema,
  profileSchema,
  projectSchema,
  skillCategorySchema,
  skillSchema,
} from '@/lib/validation';
import { saveSettings, getSettings, type SiteSettings, ACCENTS } from '@/lib/settings';
import { slugify, toListJson } from '@/lib/utils';

function revalidatePublic() {
  for (const path of ['/', '/projects', '/resume', '/sitemap.xml']) revalidatePath(path);
}

async function audit(action: string, entity: string, id?: string) {
  const session = await requireAdmin();
  await logAudit(session.adminId, action, entity, id);
  return session;
}

/* ── Profile ─────────────────────────────────────────────────────────── */
export async function saveProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const raw = {
    fullName: text(formData, 'fullName'),
    headline: text(formData, 'headline'),
    subheadline: text(formData, 'subheadline'),
    intro: text(formData, 'intro'),
    aboutIntro: text(formData, 'aboutIntro'),
    aboutJourney: text(formData, 'aboutJourney'),
    philosophy: text(formData, 'philosophy'),
    interests: text(formData, 'interests'),
    location: text(formData, 'location'),
    email: text(formData, 'email'),
    phone: text(formData, 'phone'),
    linkedinUrl: text(formData, 'linkedinUrl'),
    githubUrl: text(formData, 'githubUrl'),
    twitterUrl: text(formData, 'twitterUrl'),
    photoUrl: text(formData, 'photoUrl'),
    availability: text(formData, 'availability'),
    yearsLabel: text(formData, 'yearsLabel'),
  };

  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, message: 'Please fix the highlighted fields.', fieldErrors: fieldErrorsFrom(parsed.error.issues) };
  }

  const data = parsed.data;
  await db.profile.upsert({ where: { id: 'main' }, update: data, create: { id: 'main', ...data } });
  await audit('update', 'profile', 'main');
  revalidatePublic();
  return { ok: true, message: 'Profile saved.' };
}

/* ── Skill categories ───────────────────────────────────────────────── */
export async function saveSkillCategoryAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = text(formData, 'id');
  const rawName = text(formData, 'name');
  const rawSlug = text(formData, 'slug') || slugify(rawName);
  const parsed = skillCategorySchema.safeParse({
    name: rawName,
    slug: rawSlug,
    description: text(formData, 'description'),
    sortOrder: numberOr(formData, 'sortOrder', 0),
  });
  if (!parsed.success) {
    return { ok: false, message: 'Check the category fields.', fieldErrors: fieldErrorsFrom(parsed.error.issues) };
  }

  const clash = await db.skillCategory.findFirst({ where: { slug: parsed.data.slug, NOT: id ? { id } : undefined } });
  if (clash) return { ok: false, message: 'That slug is already used by another category.', fieldErrors: { slug: 'Slug must be unique.' } };

  if (id) {
    await db.skillCategory.update({ where: { id }, data: parsed.data });
  } else {
    await db.skillCategory.create({ data: parsed.data });
  }
  await audit(id ? 'update' : 'create', 'skillCategory', id);
  revalidatePublic();
  return { ok: true, message: id ? 'Category updated.' : 'Category created.' };
}

export async function deleteSkillCategoryAction(formData: FormData) {
  await requireAdmin();
  const id = text(formData, 'id');
  if (!id) return;
  const count = await db.skill.count({ where: { categoryId: id } });
  if (count > 0) {
    // Refuse rather than silently cascade-delete skills.
    revalidatePath('/admin/skills');
    return;
  }
  await db.skillCategory.delete({ where: { id } });
  await audit('delete', 'skillCategory', id);
  revalidatePublic();
}

/* ── Skills ─────────────────────────────────────────────────────────── */
export async function saveSkillAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = text(formData, 'id');
  const proficiencyRaw = text(formData, 'proficiency');
  const parsed = skillSchema.safeParse({
    name: text(formData, 'name'),
    categoryId: text(formData, 'categoryId'),
    levelLabel: text(formData, 'levelLabel'),
    proficiency: proficiencyRaw === '' ? null : proficiencyRaw,
    note: text(formData, 'note'),
    sortOrder: numberOr(formData, 'sortOrder', 0),
    isVisible: bool(formData, 'isVisible'),
  });
  if (!parsed.success) {
    return { ok: false, message: 'Check the skill fields.', fieldErrors: fieldErrorsFrom(parsed.error.issues) };
  }
  if (id) {
    await db.skill.update({ where: { id }, data: parsed.data });
  } else {
    await db.skill.create({ data: parsed.data });
  }
  await audit(id ? 'update' : 'create', 'skill', id);
  revalidatePublic();
  return { ok: true, message: id ? 'Skill updated.' : 'Skill added.' };
}

export async function deleteSkillAction(formData: FormData) {
  await requireAdmin();
  const id = text(formData, 'id');
  if (!id) return;
  await db.skill.delete({ where: { id } });
  await audit('delete', 'skill', id);
  revalidatePublic();
}

/** Reorder by swapping sortOrder with the adjacent sibling. */
export async function moveSkillAction(formData: FormData) {
  await requireAdmin();
  const id = text(formData, 'id');
  const direction = text(formData, 'direction');
  const skill = await db.skill.findUnique({ where: { id } });
  if (!skill) return;

  const siblings = await db.skill.findMany({
    where: { categoryId: skill.categoryId },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
  const index = siblings.findIndex((s) => s.id === id);
  const swapWith = direction === 'up' ? siblings[index - 1] : siblings[index + 1];
  if (!swapWith) return;

  await db.$transaction([
    db.skill.update({ where: { id: skill.id }, data: { sortOrder: swapWith.sortOrder } }),
    db.skill.update({ where: { id: swapWith.id }, data: { sortOrder: skill.sortOrder } }),
  ]);
  revalidatePublic();
}

export async function moveSkillCategoryAction(formData: FormData) {
  await requireAdmin();
  const id = text(formData, 'id');
  const direction = text(formData, 'direction');
  const all = await db.skillCategory.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] });
  const index = all.findIndex((c) => c.id === id);
  const swapWith = direction === 'up' ? all[index - 1] : all[index + 1];
  if (!swapWith) return;
  await db.$transaction([
    db.skillCategory.update({ where: { id: all[index]!.id }, data: { sortOrder: swapWith.sortOrder } }),
    db.skillCategory.update({ where: { id: swapWith.id }, data: { sortOrder: all[index]!.sortOrder } }),
  ]);
  revalidatePublic();
}

/* ── Experience ─────────────────────────────────────────────────────── */
export async function saveExperienceAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = text(formData, 'id');
  const parsed = experienceSchema.safeParse({
    company: text(formData, 'company'),
    role: text(formData, 'role'),
    employment: text(formData, 'employment'),
    location: text(formData, 'location'),
    startDate: text(formData, 'startDate'),
    endDate: text(formData, 'endDate'),
    isCurrent: bool(formData, 'isCurrent'),
    summary: text(formData, 'summary'),
    highlights: text(formData, 'highlights'),
    sortOrder: numberOr(formData, 'sortOrder', 0),
    isVisible: bool(formData, 'isVisible'),
  });
  if (!parsed.success) {
    return { ok: false, message: 'Check the experience fields.', fieldErrors: fieldErrorsFrom(parsed.error.issues) };
  }
  const data = { ...parsed.data, highlights: toListJson(parsed.data.highlights) };
  if (id) await db.experience.update({ where: { id }, data });
  else await db.experience.create({ data });
  await audit(id ? 'update' : 'create', 'experience', id);
  revalidatePublic();
  return { ok: true, message: id ? 'Experience updated.' : 'Experience added.' };
}

export async function deleteExperienceAction(formData: FormData) {
  await requireAdmin();
  const id = text(formData, 'id');
  if (!id) return;
  await db.experience.delete({ where: { id } });
  await audit('delete', 'experience', id);
  revalidatePublic();
}

/* ── Education ──────────────────────────────────────────────────────── */
export async function saveEducationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = text(formData, 'id');
  const parsed = educationSchema.safeParse({
    institution: text(formData, 'institution'),
    degree: text(formData, 'degree'),
    field: text(formData, 'field'),
    startYear: text(formData, 'startYear'),
    endYear: text(formData, 'endYear'),
    isCurrent: bool(formData, 'isCurrent'),
    grade: text(formData, 'grade'),
    description: text(formData, 'description'),
    sortOrder: numberOr(formData, 'sortOrder', 0),
    isVisible: bool(formData, 'isVisible'),
  });
  if (!parsed.success) {
    return { ok: false, message: 'Check the education fields.', fieldErrors: fieldErrorsFrom(parsed.error.issues) };
  }
  if (id) await db.education.update({ where: { id }, data: parsed.data });
  else await db.education.create({ data: parsed.data });
  await audit(id ? 'update' : 'create', 'education', id);
  revalidatePublic();
  return { ok: true, message: id ? 'Education updated.' : 'Education added.' };
}

export async function deleteEducationAction(formData: FormData) {
  await requireAdmin();
  const id = text(formData, 'id');
  if (!id) return;
  await db.education.delete({ where: { id } });
  await audit('delete', 'education', id);
  revalidatePublic();
}

/* ── Certifications ─────────────────────────────────────────────────── */
export async function saveCertificationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = text(formData, 'id');
  const parsed = certificationSchema.safeParse({
    title: text(formData, 'title'),
    issuer: text(formData, 'issuer'),
    issueDate: text(formData, 'issueDate'),
    credentialId: text(formData, 'credentialId'),
    credentialUrl: text(formData, 'credentialUrl'),
    imageUrl: text(formData, 'imageUrl'),
    description: text(formData, 'description'),
    sortOrder: numberOr(formData, 'sortOrder', 0),
    isVisible: bool(formData, 'isVisible'),
  });
  if (!parsed.success) {
    return { ok: false, message: 'Check the certification fields.', fieldErrors: fieldErrorsFrom(parsed.error.issues) };
  }
  if (id) await db.certification.update({ where: { id }, data: parsed.data });
  else await db.certification.create({ data: parsed.data });
  await audit(id ? 'update' : 'create', 'certification', id);
  revalidatePublic();
  return { ok: true, message: id ? 'Certification updated.' : 'Certification added.' };
}

export async function deleteCertificationAction(formData: FormData) {
  await requireAdmin();
  const id = text(formData, 'id');
  if (!id) return;
  await db.certification.delete({ where: { id } });
  await audit('delete', 'certification', id);
  revalidatePublic();
}

/* ── Projects ───────────────────────────────────────────────────────── */
export async function saveProjectAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = text(formData, 'id');
  const parsed = projectSchema.safeParse({
    title: text(formData, 'title'),
    slug: text(formData, 'slug'),
    tagline: text(formData, 'tagline'),
    summary: text(formData, 'summary'),
    problem: text(formData, 'problem'),
    objectives: text(formData, 'objectives'),
    tools: text(formData, 'tools'),
    methodology: text(formData, 'methodology'),
    keyFindings: text(formData, 'keyFindings'),
    results: text(formData, 'results'),
    repoUrl: text(formData, 'repoUrl'),
    liveUrl: text(formData, 'liveUrl'),
    docUrl: text(formData, 'docUrl'),
    coverImage: text(formData, 'coverImage'),
    category: text(formData, 'category'),
    status: text(formData, 'status', 'DRAFT'),
    featured: bool(formData, 'featured'),
    sortOrder: numberOr(formData, 'sortOrder', 0),
  });
  if (!parsed.success) {
    return { ok: false, message: 'Check the project fields.', fieldErrors: fieldErrorsFrom(parsed.error.issues) };
  }

  const clash = await db.project.findFirst({ where: { slug: parsed.data.slug, NOT: id ? { id } : undefined } });
  if (clash) return { ok: false, message: 'Another project already uses that slug.', fieldErrors: { slug: 'Slug must be unique.' } };

  const data = {
    ...parsed.data,
    objectives: toListJson(parsed.data.objectives),
    keyFindings: toListJson(parsed.data.keyFindings),
  };

  if (id) {
    await db.project.update({ where: { id }, data });
  } else {
    await db.project.create({ data });
  }
  await audit(id ? 'update' : 'create', 'project', id);
  revalidatePublic();
  if (id) revalidatePath(`/projects/${parsed.data.slug}`);
  return { ok: true, message: id ? 'Project saved.' : 'Project created.' };
}

export async function deleteProjectAction(formData: FormData) {
  await requireAdmin();
  const id = text(formData, 'id');
  if (!id) return;
  await db.project.delete({ where: { id } });
  await audit('delete', 'project', id);
  revalidatePublic();
}

export async function deleteProjectImageAction(formData: FormData) {
  await requireAdmin();
  const id = text(formData, 'id');
  if (!id) return;
  await db.projectImage.delete({ where: { id } });
  revalidatePublic();
}

/* ── Settings ───────────────────────────────────────────────────────── */
function parsePairs(raw: string): { label: string; value: string; enabled: boolean }[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label = '', value = '', flag = 'on'] = line.split('|').map((p) => p.trim());
      return { label, value, enabled: flag.toLowerCase() !== 'off' };
    })
    .filter((row) => row.label && row.value);
}

export async function saveSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const current = await getSettings();
  const accent = text(formData, 'accent', 'teal');
  const defaultTheme = text(formData, 'defaultTheme', 'dark');

  const sections = { ...current.sections };
  for (const key of Object.keys(sections)) {
    sections[key] = bool(formData, `section_${key}`);
  }

  const navRows = parsePairs(text(formData, 'nav'));
  const socialRows = parsePairs(text(formData, 'socials'));

  const next: SiteSettings = {
    ...current,
    siteName: text(formData, 'siteName', current.siteName).slice(0, 90) || current.siteName,
    siteDescription: text(formData, 'siteDescription', current.siteDescription).slice(0, 400),
    accent: accent in ACCENTS ? (accent as SiteSettings['accent']) : current.accent,
    defaultTheme: defaultTheme === 'light' ? 'light' : defaultTheme === 'system' ? 'system' : 'dark',
    allowThemeSwitch: bool(formData, 'allowThemeSwitch'),
    allowAccentSwitch: bool(formData, 'allowAccentSwitch'),
    analyticsEnabled: bool(formData, 'analyticsEnabled'),
    sections,
    nav: navRows.length ? navRows.map((row) => ({ label: row.label, href: row.value, enabled: row.enabled })) : current.nav,
    socials: socialRows.length ? socialRows.map((row) => ({ label: row.label, url: row.value, enabled: row.enabled })) : current.socials,
    seo: {
      titleTemplate: text(formData, 'titleTemplate', current.seo.titleTemplate).slice(0, 120),
      keywords: text(formData, 'keywords', current.seo.keywords).slice(0, 600),
      ogImage: text(formData, 'ogImage', current.seo.ogImage).slice(0, 500),
      twitterHandle: text(formData, 'twitterHandle', current.seo.twitterHandle).slice(0, 60),
      canonicalBase: text(formData, 'canonicalBase', current.seo.canonicalBase).replace(/\/$/, '').slice(0, 200),
    },
    privacyNotice: {
      enabled: bool(formData, 'privacyEnabled'),
      text: text(formData, 'privacyText', current.privacyNotice.text).slice(0, 1500),
    },
    maintenance: {
      enabled: bool(formData, 'maintenanceEnabled'),
      message: text(formData, 'maintenanceMessage', current.maintenance.message).slice(0, 300),
    },
    // Payments stay off: no checkout code ships until it is explicitly built. See docs/PAYMENTS.md.
    paymentsEnabled: false,
  };

  // Guard against wiping the nav / socials to make the site unnavigable.
  if (!next.nav.some((item) => item.enabled)) {
    return { ok: false, message: 'At least one navigation item must stay enabled.' };
  }

  await saveSettings(next);
  await audit('update', 'settings', 'site');
  revalidatePublic();
  revalidatePath('/admin', 'layout');
  return { ok: true, message: 'Settings saved and published.' };
}
