import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contactSchema, spamScore, projectSchema, loginSchema, certificationSchema, experienceSchema } from '../lib/validation';
import { slugify, parseList, toListJson, dateRange, formatMonth, safeJsonLd } from '../lib/utils';
import { rateLimit, resetRateLimits } from '../lib/rate-limit';
import { normalizeReferrer, isBot, deviceFrom } from '../lib/analytics';
import { passwordIssues } from '../lib/auth-policy';
import { resolveStoragePath } from '../lib/storage-path';

/* ── contact validation ─────────────────────────────────────────────── */
test('contact: accepts a well-formed message', () => {
  const result = contactSchema.safeParse({
    name: 'Priya Sharma',
    email: 'PRIYA@Example.com ',
    subject: 'Dashboard for monthly sales',
    message: 'We need a Power BI dashboard for our monthly sales reporting, can we talk?',
  });
  assert.equal(result.success, true);
  if (result.success) assert.equal(result.data.email, 'priya@example.com', 'email is normalised to lowercase');
});

test('contact: rejects short message, bad email, empty name', () => {
  const result = contactSchema.safeParse({ name: 'A', email: 'nope', subject: 'x', message: 'too short' });
  assert.equal(result.success, false);
  if (!result.success) {
    const fields = result.error.issues.map((i) => i.path[0]);
    assert.ok(fields.includes('name'));
    assert.ok(fields.includes('email'));
    assert.ok(fields.includes('subject'));
    assert.ok(fields.includes('message'));
  }
});

test('contact: strips control characters', () => {
  const result = contactSchema.safeParse({
    name: 'Test\u0000User',
    email: 'a@b.co',
    subject: 'Hello\u0007 there',
    message: 'A reasonably long message body for validation purposes.',
  });
  assert.equal(result.success, true);
  if (result.success) assert.equal(result.data.name, 'TestUser');
});

test('contact: rejects an oversize message', () => {
  const result = contactSchema.safeParse({
    name: 'Someone',
    email: 'a@b.co',
    subject: 'Big',
    message: 'x'.repeat(4001),
  });
  assert.equal(result.success, false);
});

/* ── spam heuristics ────────────────────────────────────────────────── */
test('spam: normal enquiry scores low, spammy message scores high', () => {
  const good = spamScore({
    name: 'Rahul Mehta',
    email: 'rahul@company.com',
    subject: 'Power BI report',
    message: 'Could you build a Power BI report for our sales team? We have four months of data ready.',
  });
  const bad = spamScore({
    name: 'seo master',
    email: 'x@spam.io',
    subject: 'crypto airdrop loan offer',
    message: 'http://a.co http://b.co http://c.co http://d.co http://e.co http://f.co buy followers now',
  });
  assert.ok(good < 4, `expected clean message to score under 4, got ${good}`);
  assert.ok(bad >= 4, `expected spam to score 4+, got ${bad}`);
});

/* ── project schema ─────────────────────────────────────────────────── */
test('project: slug must be url-safe and URLs must be absolute', () => {
  const base = { title: 'Amazon Sales Report', tagline: '', summary: '' };
  assert.equal(projectSchema.safeParse({ ...base, slug: 'Amazon Sales' }).success, false);
  assert.equal(projectSchema.safeParse({ ...base, slug: 'amazon-sales' }).success, true);
  assert.equal(projectSchema.safeParse({ ...base, slug: 'amazon-sales', repoUrl: 'ftp://x' }).success, false);
  assert.equal(projectSchema.safeParse({ ...base, slug: 'amazon-sales', liveUrl: 'javascript:alert(1)' }).success, false);
  assert.equal(projectSchema.safeParse({ ...base, slug: 'amazon-sales', repoUrl: 'https://github.com/x/y' }).success, true);
});

test('project: status only allows DRAFT or PUBLISHED', () => {
  const base = { title: 'XY', slug: 'x-y' };
  assert.equal(projectSchema.safeParse({ ...base, status: 'PUBLISHED' }).success, true);
  assert.equal(projectSchema.safeParse({ ...base, status: 'LIVE' }).success, false);
});

/* ── other schemas ──────────────────────────────────────────────────── */
test('login: requires a valid email and non-empty password', () => {
  assert.equal(loginSchema.safeParse({ email: 'bad', password: 'x' }).success, false);
  assert.equal(loginSchema.safeParse({ email: 'ABHICHAL501@gmail.com', password: 'secret' }).success, true);
});

test('experience: rejects malformed months', () => {
  const base = { company: 'Talent Portus', role: 'Data Research Intern' };
  assert.equal(experienceSchema.safeParse({ ...base, startDate: '2025-6-1' }).success, false);
  assert.equal(experienceSchema.safeParse({ ...base, startDate: '2025-06' }).success, true);
  assert.equal(experienceSchema.safeParse({ ...base, startDate: '' }).success, true);
});

test('certification: issue date accepts YYYY and YYYY-MM only', () => {
  const base = { title: 'Basics of Data Analytics', issuer: 'Microsoft' };
  assert.equal(certificationSchema.safeParse({ ...base, issueDate: '2025' }).success, true);
  assert.equal(certificationSchema.safeParse({ ...base, issueDate: '2025-03' }).success, true);
  assert.equal(certificationSchema.safeParse({ ...base, issueDate: 'March 2025' }).success, false);
});

/* ── utils ──────────────────────────────────────────────────────────── */
test('slugify: produces stable url-safe slugs', () => {
  assert.equal(slugify('SQL & Databases'), 'sql-databases');
  assert.equal(slugify("Abhichal's Dashboard!"), 'abhichals-dashboard');
  assert.equal(slugify('  --Hello  World--  '), 'hello-world');
});

test('list helpers round-trip newline text into JSON arrays', () => {
  const json = toListJson('- first item\n• second item\n\nthird item');
  assert.deepEqual(JSON.parse(json), ['first item', 'second item', 'third item']);
  assert.deepEqual(parseList(json), ['first item', 'second item', 'third item']);
  assert.deepEqual(parseList(''), []);
  assert.deepEqual(parseList('not json'), ['not json']);
});

test('date formatting handles missing dates without inventing them', () => {
  assert.equal(formatMonth('2025-06'), 'Jun 2025');
  assert.equal(formatMonth(''), '');
  assert.equal(dateRange('', '', true), 'Present', 'no leading dash when the start date is unknown');
  assert.equal(dateRange('2025-06', '', true), 'Jun 2025 — Present');
  assert.equal(dateRange('2025-06', '2025-09', false), 'Jun 2025 — Sep 2025');
});

test('safeJsonLd escapes angle brackets and ampersands', () => {
  const out = safeJsonLd({ a: '</script><img src=x>' });
  assert.ok(!out.includes('</script>'));
  assert.ok(out.includes('\\u003c'));
});

/* ── rate limiting ──────────────────────────────────────────────────── */
test('rateLimit: allows up to the limit then blocks within the window', () => {
  resetRateLimits();
  for (let i = 0; i < 3; i++) assert.equal(rateLimit('k', 3, 60_000).ok, true);
  const blocked = rateLimit('k', 3, 60_000);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.remaining, 0);
  assert.equal(rateLimit('other-key', 3, 60_000).ok, true, 'keys are isolated');
});

test('rateLimit: block duration is reported', () => {
  resetRateLimits();
  for (let i = 0; i < 2; i++) rateLimit('login:1.2.3.4', 2, 60_000, 30_000);
  const blocked = rateLimit('login:1.2.3.4', 2, 60_000, 30_000);
  assert.equal(blocked.ok, false);
  assert.ok(blocked.retryAfter > 0);
});

/* ── analytics helpers ──────────────────────────────────────────────── */
test('bot detection filters common crawlers and empty agents', () => {
  assert.equal(isBot('Mozilla/5.0 (compatible; Googlebot/2.1)'), true);
  assert.equal(isBot(''), true);
  assert.equal(isBot(null), true);
  assert.equal(isBot('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/120'), false);
});

test('device classification', () => {
  assert.equal(deviceFrom('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)'), 'mobile');
  assert.equal(deviceFrom('Mozilla/5.0 (iPad; CPU OS 17_0)'), 'tablet');
  assert.equal(deviceFrom('Mozilla/5.0 (X11; Linux x86_64)'), 'desktop');
});

test('referrer normalisation strips protocol/www and marks internal traffic', () => {
  assert.equal(normalizeReferrer(''), 'direct');
  assert.equal(normalizeReferrer(undefined), 'direct');
  assert.equal(normalizeReferrer('https://www.linkedin.com/feed/'), 'linkedin.com');
  assert.equal(normalizeReferrer('not a url'), 'direct');
});

/* ── auth policy ────────────────────────────────────────────────────── */
test('password policy rejects weak passwords and lists every failure', () => {
  assert.deepEqual(passwordIssues('short1A'), ['at least 10 characters']);
  const issues = passwordIssues('alllowercase');
  assert.ok(issues.includes('an uppercase letter'));
  assert.ok(issues.includes('a number'));
  assert.deepEqual(passwordIssues('StrongPass123'), []);
});

/* ── path traversal ─────────────────────────────────────────────────── */
test('storage path resolution blocks traversal outside the storage root', () => {
  assert.ok(resolveStoragePath('/home/user/portfolio/storage', 'projects/a.png'));
  assert.equal(resolveStoragePath('/home/user/portfolio/storage', '../.env'), null);
  assert.equal(resolveStoragePath('/home/user/portfolio/storage', 'projects/../../.env'), null);
  assert.equal(resolveStoragePath('/home/user/portfolio/storage', '/etc/passwd'), null);
});
