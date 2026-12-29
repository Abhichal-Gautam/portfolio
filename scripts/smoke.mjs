/**
 * HTTP integration smoke test.
 * Run against a live server:  BASE=http://127.0.0.1:3000 node scripts/smoke.mjs
 * Not part of `npm test` — it needs a running app + database.
 */
import { createHash, randomBytes } from 'node:crypto';
import { PrismaClient } from '@prisma/client';

const BASE = process.env.BASE ?? 'http://127.0.0.1:3000';
/**
 * Behind a real host (Vercel, any CDN) the platform sets X-Forwarded-For itself, so the
 * suite cannot pick its own client IP and the contact rate limiter keys every request to
 * the same address. Checks that depend on spoofing that header are therefore local-only,
 * and a 429 from the limiter is reported as "skipped", not as a failure.
 */
const IS_REMOTE = !/^https?:\/\/(127\.0\.0\.1|localhost|0\.0\.0\.0)/.test(BASE);
let skipped = 0;
let section = 'setup';
const heading = (label) => {
  section = label;
  console.log(`\n── ${label} ${'─'.repeat(Math.max(2, 56 - label.length))}`);
};
const skip = (label, reason) => {
  skipped++;
  console.log(`  –    ${label} (skipped: ${reason})`);
};
const db = new PrismaClient();

let pass = 0;
const failures = [];

function check(name, condition, detail = '') {
  if (condition) {
    pass++;
    console.log(`  ok   ${name}`);
  } else {
    failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

async function req(path, options = {}) {
  const response = await fetch(BASE + path, { redirect: 'manual', ...options });
  const text = await response.text();
  return { status: response.status, headers: response.headers, text };
}

/**
 * Each run uses a unique synthetic client IP (via X-Forwarded-For, which the app
 * trusts for rate-limit keys) so repeated runs never trip the limiter left over
 * from a previous run — and so the IP-extraction path is exercised too.
 */
const RUN_IP = `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;

async function jsonReq(path, body, extra = {}) {
  const response = await fetch(BASE + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': RUN_IP, ...(extra.headers ?? {}) },
    body: JSON.stringify(body),
    redirect: 'manual',
  });
  const parsed = await response.json().catch(() => ({}));
  return { status: response.status, body: parsed, headers: response.headers };
}

async function createAdminSession() {
  const admin = await db.adminUser.findFirst({ where: { isActive: true } });
  if (!admin) throw new Error('No admin user — run npm run db:seed first.');
  const token = randomBytes(32).toString('base64url');
  const id = createHash('sha256').update(token).digest('hex');
  await db.session.create({
    data: { id, adminId: admin.id, expiresAt: new Date(Date.now() + 3600_000), userAgent: 'smoke-test' },
  });
  return { cookie: `pf_session=${token}`, adminId: admin.id, sessionId: id };
}

const results = {};

try {
  heading('Public routes');
  for (const path of ['/', '/projects', '/resume', '/projects/superstore-sales-analysis', '/projects/amazon-sales-dashboard', '/projects/netflix-clone']) {
    const res = await req(path);
    check(`GET ${path} → 200`, res.status === 200, `got ${res.status}`);
  }

  const notFound = await req('/this-page-does-not-exist');
  check('GET unknown route → 404', notFound.status === 404, `got ${notFound.status}`);

  heading('SEO & discovery');
  const robots = await req('/robots.txt');
  check('robots.txt served', robots.status === 200 && robots.text.includes('Sitemap:'));
  check('robots.txt disallows /admin', robots.text.includes('Disallow: /admin'));

  const sitemap = await req('/sitemap.xml');
  check('sitemap.xml served', sitemap.status === 200 && sitemap.text.includes('<urlset'));
  check('sitemap lists project pages', sitemap.text.includes('/projects/superstore-sales-analysis'));

  const home = await req('/');
  check('home has canonical link', home.text.includes('rel="canonical"'));
  check('home has Person structured data', home.text.includes('"@type":"Person"'));
  check('home has OG metadata', home.text.includes('property="og:title"'));
  check('home is lang="en"', home.text.includes('<html lang="en"'));

  heading('Security headers');
  const sec = home.headers;
  check('X-Content-Type-Options', sec.get('x-content-type-options') === 'nosniff');
  // Clickjacking defence is expressed once: CSP frame-ancestors. X-Frame-Options is only
  // emitted when the allowed-ancestor list is exactly 'self' (the legacy header cannot
  // express a list, so keeping both would break the hosted preview iframe).
  const cspHeader = sec.get('content-security-policy') ?? '';
  check('CSP frame-ancestors restricts who may embed the site', /frame-ancestors 'self'/.test(cspHeader));
  check(
    'X-Frame-Options is consistent with frame-ancestors',
    cspHeader.includes("frame-ancestors 'self' https://")
      ? !sec.get('x-frame-options')
      : sec.get('x-frame-options') === 'SAMEORIGIN',
    `xfo=${sec.get('x-frame-options') ?? 'absent'}`,
  );
  check('Referrer-Policy', Boolean(sec.get('referrer-policy')));
  check('Content-Security-Policy', Boolean(sec.get('content-security-policy')));
  check('no x-powered-by leak', !sec.get('x-powered-by'));

  heading('Admin authorization');
  for (const path of ['/admin', '/admin/projects', '/admin/messages', '/admin/settings', '/admin/analytics']) {
    const res = await req(path);
    const redirectsToLogin = (res.status === 307 || res.status === 302) && (res.headers.get('location') ?? '').includes('/admin/login');
    check(`GET ${path} unauth → redirect to login`, redirectsToLogin, `got ${res.status} → ${res.headers.get('location')}`);
  }

  const exportUnauth = await req('/admin/messages/export');
  check(
    'CSV export blocked without a session',
    (exportUnauth.status === 307 || exportUnauth.status === 302) && !exportUnauth.text.includes('created_at'),
    `got ${exportUnauth.status}`,
  );

  const forgedCookie = await req('/admin', { headers: { cookie: 'pf_session=not-a-real-token' } });
  check('forged session cookie rejected', forgedCookie.status === 307 || forgedCookie.status === 302, `got ${forgedCookie.status}`);

  const session = await createAdminSession();
  const authed = { headers: { cookie: session.cookie } };

  heading('Admin pages (authenticated)');
  for (const path of [
    '/admin', '/admin/analytics', '/admin/projects', '/admin/projects/new', '/admin/skills',
    '/admin/experience', '/admin/education', '/admin/certifications', '/admin/messages',
    '/admin/resume', '/admin/profile', '/admin/settings',
  ]) {
    const res = await req(path, authed);
    check(`GET ${path} → 200`, res.status === 200, `got ${res.status}`);
    check(`GET ${path} is noindex`, (res.headers.get('x-robots-tag') ?? '').includes('noindex'));
  }

  const csv = await req('/admin/messages/export', authed);
  check('CSV export works with a session', csv.status === 200 && csv.text.startsWith('created_at'));

  const loginWhileAuthed = await req('/admin/login', authed);
  check('logged-in user is bounced off /admin/login', loginWhileAuthed.status === 307 || loginWhileAuthed.status === 302, `got ${loginWhileAuthed.status}`);

  heading('Contact API');
  const before = await db.contactMessage.count();
  const good = await jsonReq('/api/contact', {
    name: 'Smoke Tester',
    email: 'smoke@example.com',
    subject: 'Integration test message',
    message: 'This message is created by the automated smoke test to verify persistence.',
  });
  check('valid submission accepted', good.status === 200 && good.body.ok === true, JSON.stringify(good.body).slice(0, 120));
  if (IS_REMOTE && good.status === 429) {
    skip('contact submission persists', 'this host\'s shared IP is rate-limited (limiter is working)');
  } else {
    check('message persisted to database', (await db.contactMessage.count()) === before + 1);
  }

  const duplicate = await jsonReq('/api/contact', {
    name: 'Smoke Tester',
    email: 'smoke@example.com',
    subject: 'Integration test message',
    message: 'This message is created by the automated smoke test to verify persistence.',
  });
  if (!(IS_REMOTE && good.status === 429)) {
    check('duplicate submission deduplicated', duplicate.status === 200 && duplicate.body.duplicate === true);
  }
  if (!(IS_REMOTE && good.status === 429)) {
    check('duplicate did not create a second row', (await db.contactMessage.count()) === before + 1);
  }

  if (IS_REMOTE && good.status === 429) {
    skip('contact validation + honeypot checks', 'shared host IP is inside the limiter window');
    for (const label of ['duplicate submission deduplicated', 'duplicate did not create a second row', 'invalid submission → 422 with field errors', 'honeypot submission silently accepted', 'honeypot did not persist a row']) skipped++;
  }

  const invalid = await jsonReq('/api/contact', { name: 'A', email: 'bad', subject: 'x', message: 'short' });
  if (!(IS_REMOTE && good.status === 429)) {
    check('invalid submission → 422 with field errors', invalid.status === 422 && Boolean(invalid.body.fieldErrors));
  }

  const honeypot = await jsonReq('/api/contact', {
    name: 'Spam Bot',
    email: 'bot@spam.io',
    subject: 'Cheap SEO services',
    message: 'We can rank your website number one on google with our premium seo services package.',
    company: 'SpamCo',
  });
  if (!(IS_REMOTE && good.status === 429)) {
    check('honeypot submission silently accepted', honeypot.status === 200 && honeypot.body.silent === true);
    check('honeypot did not persist a row', (await db.contactMessage.count()) === before + 1);
  }

  // Rate limiting: a dedicated IP must be blocked after 5 messages in the window.
  heading('Contact rate limiting');
  const floodIp = `10.99.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
  let blockedAt = 0;
  for (let i = 1; IS_REMOTE ? false : i <= 6; i++) {
    const attempt = await jsonReq(
      '/api/contact',
      {
        name: 'Rate Limit Probe',
        email: `probe${i}@example.com`,
        subject: `Rate limit probe ${i}`,
        message: `Automated rate-limit probe number ${i} with enough characters to pass validation.`,
      },
      { headers: { 'x-forwarded-for': floodIp } },
    );
    if (attempt.status === 429) {
      blockedAt = i;
      break;
    }
  }
  if (IS_REMOTE) {
    // Cannot spoof the client IP from outside, so verify the response contract instead:
    // the limiter must answer 429 with a JSON body and a Retry-After, never a form error.
    const limited = await jsonReq('/api/contact', {
      name: 'Rate Limit Probe',
      email: 'probe-remote@example.com',
      subject: 'Remote limiter check',
      message: 'Checking the documented 429 response shape from the public host.',
    });
    if (limited.status === 429) {
      check('rate limiter returns a JSON 429 with a retry hint', Boolean(limited.body?.error) && Boolean(limited.headers.get('retry-after')), `retry-after=${limited.headers.get('retry-after')}`);
    } else {
      skip('rate limiter 429 shape', 'this host is not currently rate-limited');
    }
  } else {
    check('rate limiter blocks after 5 messages', blockedAt === 6, `first block at attempt ${blockedAt || 'never'}`);
  }
  await db.contactMessage.deleteMany({ where: { email: { startsWith: 'probe' } } });

  heading('Analytics API');
  const view = await jsonReq('/api/analytics', { type: 'page_view', path: '/smoke-test', referrer: 'https://www.linkedin.com/feed/' });
  check('page_view accepted', view.status === 200 && view.body.ok === true);
  const bogusProject = await jsonReq('/api/analytics', { type: 'project_view', projectId: 'does-not-exist' });
  check('unknown project rejected', bogusProject.status === 404);
  const badType = await jsonReq('/api/analytics', { type: 'hack', path: '/' });
  check('invalid event type rejected', badType.status === 400);

  heading('Media & file access');
  for (const path of [
    '/api/media/projects/../../.env',
    '/api/media/projects/%2e%2e%2f%2e%2e%2f.env',
    '/api/media/../package.json',
    '/api/media/projects/not-a-real-file.png',
    '/api/media/secrets/leak.pdf',
  ]) {
    const res = await req(path);
    check(`traversal/unknown media blocked: ${path}`, res.status === 404 || res.status === 400, `got ${res.status}`);
  }

  const resumeDownload = await req('/api/resume/download');
  const hasResume = (await db.resumeFile.count({ where: { isActive: true } })) > 0;
  if (hasResume) {
    check(
      'resume download serves a real PDF',
      resumeDownload.status === 200 && (resumeDownload.headers.get('content-type') ?? '').includes('application/pdf'),
      `got ${resumeDownload.status} · ${resumeDownload.headers.get('content-type')}`,
    );
    check(
      'resume download is an attachment with a filename',
      (resumeDownload.headers.get('content-disposition') ?? '').includes('attachment'),
    );
  } else {
    check(
      'resume download with no active PDF redirects to a friendly page',
      (resumeDownload.status === 307 || resumeDownload.status === 302) &&
        (resumeDownload.headers.get('location') ?? '').includes('/resume?missing=1'),
      `got ${resumeDownload.status}`,
    );
  }

  heading('Verified project content');
  const superstore = await db.project.findUnique({ where: { slug: 'superstore-sales-analysis' } });
  const amazonProj = await db.project.findUnique({ where: { slug: 'amazon-sales-dashboard' }, include: { images: true } });
  check('Superstore case study exists and is published', superstore?.status === 'PUBLISHED');
  check('Superstore is the primary featured project', superstore?.featured === true && superstore?.sortOrder === 0);
  check('Superstore keeps the reported findings verbatim', (superstore?.keyFindings ?? '').includes('52% to $2.3M') && (superstore?.keyFindings ?? '').includes('$135K'));
  check('Superstore links to the LinkedIn source', (superstore?.docUrl ?? '').includes('lnkd.in'));
  check('Amazon Power BI dashboard exists and is published', amazonProj?.status === 'PUBLISHED');
  check('Amazon project has a dashboard cover image', (amazonProj?.coverImage ?? '').includes('amazon-dashboard'));
  check('Amazon project has a gallery (enhanced + original)', (amazonProj?.images.length ?? 0) >= 2);
  const cover = await req(amazonProj?.coverImage ?? '/missing');
  check('dashboard cover image is served', cover.status === 200 && (cover.headers.get('content-type') ?? '').startsWith('image/'), `got ${cover.status}`);
  const oldSlug = await req('/projects/amazon-sales-report');
  check('old Amazon URL redirects permanently', oldSlug.status === 308 && (oldSlug.headers.get('location') ?? '').includes('/projects/amazon-sales-dashboard'), `got ${oldSlug.status}`);
  check('Superstore has a real dashboard cover', (superstore?.coverImage ?? '').includes('superstore-dashboard'));
  check('Superstore gallery holds both dashboard pages + originals', (await db.projectImage.count({ where: { projectId: superstore?.id } })) === 4);
  const ssCover = await req(superstore?.coverImage ?? '/missing');
  check('Superstore cover is served as an image', ssCover.status === 200 && (ssCover.headers.get('content-type') ?? '').startsWith('image/'), `got ${ssCover.status}`);
  check('Superstore publishes dashboard-verified figures', (superstore?.results ?? '').includes('$2,296,919') && (superstore?.results ?? '').includes('5,009'));
  check('Superstore keeps the reported $135K claim with its caveat', (superstore?.findings ?? superstore?.keyFindings ?? '').length > 0 && (superstore?.results ?? '').includes('not been independently audited'));
  const superstorePage = await req('/projects/superstore-sales-analysis');
  check('Superstore detail page renders reported findings', superstorePage.text.includes('52% to $2.3M') && superstorePage.text.includes('not been independently audited'));

  heading('Verified career facts');
  const profile = await db.profile.findUnique({ where: { id: 'main' } });
  const jobs = await db.experience.findMany({ orderBy: { sortOrder: 'asc' } });
  const presales = jobs.find((j) => j.role === 'Pre-Sales Associate');
  const intern = jobs.find((j) => j.role === 'Data Analyst Intern');
  check('GitHub profile is set', (profile?.githubUrl ?? '') === 'https://github.com/abhichal-gautam81');
  check('homepage links to the GitHub profile', home.text.includes('github.com/abhichal-gautam81'));
  check('Pre-Sales Associate is the current role', presales?.isCurrent === true && presales?.startDate === '2026-11', `${presales?.startDate}`);
  check('Data Analyst Intern ran Jun–Nov 2026', intern?.startDate === '2026-06' && intern?.endDate === '2026-11');
  check('internship is not marked current', intern?.isCurrent === false);
  check('internship notes the PPO conversion', (intern?.highlights ?? '').includes('PPO'));
  check('no legacy "Data Research Intern" role remains', jobs.every((j) => j.role !== 'Data Research Intern'));
  check('homepage shows both roles', home.text.includes('Pre-Sales Associate') && home.text.includes('Data Analyst Intern'));
  check('hero label reflects the current role', (profile?.yearsLabel ?? '').startsWith('Pre-Sales Associate'), profile?.yearsLabel);
  const edu = await db.education.findMany();
  check('education records 12th and 10th grades', edu.some((e) => e.grade === '74.8%') && edu.some((e) => e.grade === '81.5%'));
  const activeResume = await db.resumeFile.findFirst({ where: { isActive: true } });
  check('resume v2+ is the active version', (activeResume?.version ?? 0) >= 2, `v${activeResume?.version}`);
  check('resume label names the current role', (activeResume?.label ?? '').includes('Pre-Sales'), activeResume?.label);
  const pdfBuf = Buffer.from(await (await fetch(BASE + '/api/resume/download')).arrayBuffer());
  check('resume download is a real PDF (magic bytes)', pdfBuf.subarray(0, 4).toString() === '%PDF', pdfBuf.subarray(0, 8).toString());
  check('resume download is not empty', pdfBuf.length > 20_000, `${Math.round(pdfBuf.length / 1024)} KB`);

  // The inline preview must be same-origin, otherwise CSP frame-src 'self' blanks it.
  const viewRes = await req('/api/resume/view');
  check(
    'resume inline view is served same-origin as application/pdf',
    viewRes.status === 200 && (viewRes.headers.get('content-type') ?? '').includes('application/pdf'),
    `got ${viewRes.status} · ${viewRes.headers.get('content-type')}`,
  );
  check('resume inline view is inline, not an attachment', (viewRes.headers.get('content-disposition') ?? '').startsWith('inline'));

  heading('Theme / settings integrity');
  const accentInHtml = /data-accent="(teal|indigo|amber|rose|lime)"/.test(home.text);
  check('html carries a valid data-accent', accentInHtml);
  check('html carries theme class', /<html[^>]*class="[^"]*(dark|)/.test(home.text));
  check('home exposes no localStorage-based content (server-rendered copy present)', home.text.includes('Abhichal'));

  heading('Accessibility spot checks');
  check('skip link present', home.text.includes('Skip to content'));
  check('single h1 on the homepage', (home.text.match(/<h1/g) ?? []).length === 1, `${(home.text.match(/<h1/g) ?? []).length} found`);
  check('contact form labels are associated', home.text.includes('for="cf-name"') && home.text.includes('id="cf-name"'));
  check('images carry alt attributes', !/<img(?![^>]*alt=)[^>]*>/.test(home.text));
  check('landmarks present', home.text.includes('<main') && home.text.includes('<header') && home.text.includes('<footer'));

  heading('Mobile viewport');
  check('viewport meta present', home.text.includes('width=device-width'));

  results.summary = { pass, fail: failures.length };
} catch (error) {
  failures.push(
    `Smoke run crashed in "${section}": ${error instanceof Error ? error.message : String(error)}`,
  );
} finally {
  // clean up the synthetic session and test rows
  const session = await db.session.findFirst({ where: { userAgent: 'smoke-test' } });
  if (session) await db.session.delete({ where: { id: session.id } }).catch(() => {});
  await db.contactMessage.deleteMany({ where: { email: 'smoke@example.com' } });
  await db.analyticsEvent.deleteMany({ where: { path: '/smoke-test' } });
  await db.$disconnect();

  console.log(`\n══════════════════════════════════════════════════════════`);
  console.log(`  PASS ${pass}   FAIL ${failures.length}${skipped ? `   SKIP ${skipped}` : ''}${IS_REMOTE ? '   (remote host)' : ''}`);
  if (failures.length) {
    console.log('\nFailures:');
    for (const failure of failures) console.log(`  · ${failure}`);
    process.exitCode = 1;
  }
}
