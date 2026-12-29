import { z } from 'zod';

const stripControl = (value: string) => value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');

const safeText = (max: number) => z.string().trim().max(max).transform(stripControl);

/** Required text field with control-character stripping applied. */
const cleanText = (min: number, max: number, message?: string) =>
  z
    .string()
    .transform(stripControl)
    .pipe(z.string().trim().min(min, message).max(max));

/** Absolute http(s) URL, or an empty string. Blocks javascript:, data: and ftp: links. */
const httpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => value === '' || /^https?:\/\/[^\s]+$/i.test(value), 'Enter a full http:// or https:// URL.');

export const contactSchema = z.object({
  name: cleanText(2, 90, 'Please share your name.'),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(160),
  subject: cleanText(3, 140, 'Add a short subject.'),
  message: cleanText(20, 4000, 'A little more detail helps — at least 20 characters.'),
  // Honeypot. Deliberately accepts any value: a filled field is handled silently
  // in the route handler (200 + no row) so bots learn nothing from the response.
  company: z.string().max(200).optional().default(''),
  startedAt: z.coerce.number().optional(),
});

export type ContactInput = z.infer<typeof contactSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email.'),
  password: z.string().min(1, 'Password is required.').max(200),
});

export const projectSchema = z.object({
  title: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]{2,80}$/, 'Slug must be lowercase letters, numbers and dashes.'),
  tagline: safeText(180).optional().default(''),
  summary: safeText(600).optional().default(''),
  problem: safeText(4000).optional().default(''),
  objectives: safeText(4000).optional().default(''),
  tools: safeText(400).optional().default(''),
  methodology: safeText(6000).optional().default(''),
  keyFindings: safeText(4000).optional().default(''),
  results: safeText(4000).optional().default(''),
  repoUrl: httpUrl.default(''),
  liveUrl: httpUrl.default(''),
  docUrl: httpUrl.default(''),
  coverImage: z.string().trim().max(500).optional().default(''),
  category: safeText(60).optional().default('Data Analytics'),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
  featured: z.coerce.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

export const skillCategorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().regex(/^[a-z0-9-]{2,60}$/),
  description: safeText(300).optional().default(''),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const skillSchema = z.object({
  name: z.string().trim().min(1).max(60),
  categoryId: z.string().trim().min(1),
  levelLabel: safeText(40).optional().default(''),
  proficiency: z
    .union([z.coerce.number().int().min(0).max(100), z.literal(''), z.null()])
    .transform((v) => (v === '' || v === null ? null : Number(v)))
    .nullable()
    .optional()
    .default(null),
  note: safeText(200).optional().default(''),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isVisible: z.coerce.boolean().default(true),
});

export const experienceSchema = z.object({
  company: z.string().trim().min(1).max(120),
  role: z.string().trim().min(1).max(120),
  employment: safeText(60).optional().default('Internship'),
  location: safeText(120).optional().default(''),
  startDate: z.string().trim().regex(/^(\d{4}-\d{2})?$/, 'Use YYYY-MM').default(''),
  endDate: z.string().trim().regex(/^(\d{4}-\d{2})?$/, 'Use YYYY-MM').default(''),
  isCurrent: z.coerce.boolean().default(false),
  summary: safeText(2000).optional().default(''),
  highlights: safeText(3000).optional().default(''),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  isVisible: z.coerce.boolean().default(true),
});

export const educationSchema = z.object({
  institution: z.string().trim().min(1).max(160),
  degree: z.string().trim().min(1).max(160),
  field: safeText(120).optional().default(''),
  startYear: z.string().trim().regex(/^(\d{4})?$/, 'Use YYYY').default(''),
  endYear: z.string().trim().regex(/^(\d{4})?$/, 'Use YYYY').default(''),
  isCurrent: z.coerce.boolean().default(false),
  grade: safeText(60).optional().default(''),
  description: safeText(1200).optional().default(''),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  isVisible: z.coerce.boolean().default(true),
});

export const certificationSchema = z.object({
  title: z.string().trim().min(1).max(160),
  issuer: z.string().trim().min(1).max(120),
  issueDate: z.string().trim().regex(/^(\d{4}(-\d{2})?)?$/, 'Use YYYY or YYYY-MM').default(''),
  credentialId: safeText(120).optional().default(''),
  credentialUrl: httpUrl.default(''),
  imageUrl: z.string().trim().max(500).optional().default(''),
  description: safeText(800).optional().default(''),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  isVisible: z.coerce.boolean().default(true),
});

export const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(90),
  headline: z.string().trim().min(2).max(180),
  subheadline: safeText(220).optional().default(''),
  intro: safeText(1200).optional().default(''),
  aboutIntro: safeText(3000).optional().default(''),
  aboutJourney: safeText(3000).optional().default(''),
  philosophy: safeText(2000).optional().default(''),
  interests: safeText(1000).optional().default(''),
  location: safeText(120).optional().default(''),
  email: z.string().trim().email(),
  phone: safeText(40).optional().default(''),
  linkedinUrl: httpUrl.default(''),
  githubUrl: httpUrl.default(''),
  twitterUrl: httpUrl.default(''),
  photoUrl: z.string().trim().max(500).optional().default(''),
  availability: safeText(120).optional().default(''),
  yearsLabel: safeText(120).optional().default(''),
});

/** A simple, deliberately conservative spam heuristic. */
export function spamScore(message: { name: string; email: string; subject: string; message: string }) {
  let score = 0;
  const text = `${message.subject} ${message.message}`.toLowerCase();
  const links = (text.match(/https?:\/\//g) ?? []).length;
  if (links > 2) score += 2;
  if (links > 5) score += 3;
  if (/(viagra|casino|loan|crypto airdrop|seo services|buy followers|bitcoin doubler)/i.test(text)) score += 4;
  if (/(.)\1{8,}/.test(text)) score += 1;
  if (message.name.split(/\s+/).length > 6) score += 1;
  if (/^(admin|test|asdf)/i.test(message.name)) score += 1;
  if (message.message.length < 30) score += 1;
  return score;
}
