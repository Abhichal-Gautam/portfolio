/**
 * Verifies the live deployment with a real browser (Playwright), because Vercel's bot
 * protection challenges plain HTTP clients that hammer the site. This drives Chromium
 * like a visitor does: it executes the challenge, loads the CSS, fetches the imagery and
 * signs into the admin panel.
 *
 *   BASE=https://your-site ADMIN_EMAIL=… ADMIN_PASSWORD=… node scripts/verify-live.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE ?? 'https://abhichal-portfolio.vercel.app';
const EMAIL = process.env.ADMIN_EMAIL ?? 'abhichal501@gmail.com';
const PASSWORD = process.env.ADMIN_PASSWORD ?? '';
const OUT = process.env.OUT ?? 'qa-live';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

const consoleErrors = [];
const pageErrors = [];
page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()));
page.on('pageerror', (e) => pageErrors.push(e.message));

const results = [];
const record = (label, pass, detail = '') => {
  results.push({ label, pass, detail });
  console.log(`  ${pass ? '\u2713' : '\u2717'} ${label}${detail ? ` — ${detail}` : ''}`);
};

async function visit(path, name, { fullPage = false } = {}) {
  const response = await page.goto(BASE + path, { waitUntil: 'load', timeout: 45_000 });
  await page.waitForTimeout(900);
  const status = response?.status() ?? 0;
  const title = await page.title();
  const h1 = await page.locator('h1').first().textContent().catch(() => null);
  const styled = await page.evaluate(() => {
    // the challenge page has no stylesheet; a real page has our accent variable
    const style = getComputedStyle(document.documentElement);
    return Boolean(style.getPropertyValue('--accent') || document.querySelector('header'));
  });
  if (name) await page.screenshot({ path: `${OUT}/${name}.png`, fullPage });
  return { status, title, h1, styled };
}

/* ── public pages ──────────────────────────────────────────────────── */
console.log('\n── Public pages (real browser) ───────────────────────────');
const home = await visit('/', 'live-home');
record('home renders with its own styles', home.status === 200 && home.styled, `status ${home.status}`);
record('home has the expected headline', (home.h1 ?? '').includes('Abhichal'), home.h1 ?? 'no h1');

const projects = await visit('/projects', 'live-projects', { fullPage: true });
record('work index renders', projects.status === 200 && projects.styled);

const superstore = await visit('/projects/superstore-sales-analysis', 'live-superstore', { fullPage: true });
record('Superstore case study renders', superstore.status === 200 && (superstore.h1 ?? '').includes('Superstore'), superstore.h1 ?? '');

/* ── imagery from Vercel Blob ──────────────────────────────────────── */
console.log('\n── Imagery (Vercel Blob) ─────────────────────────────────');
const images = await page.evaluate(() =>
  [...document.images].map((img) => ({ src: img.currentSrc || img.src, ok: img.complete && img.naturalWidth > 0 })),
);
const blobImages = images.filter((i) => i.src.includes('blob.vercel-storage.com'));
record('dashboard images load from Vercel Blob', blobImages.length > 0 && blobImages.every((i) => i.ok), `${blobImages.filter((i) => i.ok).length}/${blobImages.length} loaded`);
record('no broken images on the page', images.every((i) => i.ok), `${images.filter((i) => !i.ok).length} broken of ${images.length}`);

/* ── resume download ───────────────────────────────────────────────── */
console.log('\n── Resume ────────────────────────────────────────────────');
await page.goto(BASE + '/resume', { waitUntil: 'load', timeout: 45_000 });
await page.waitForTimeout(600);
const download = await page.request.get(BASE + '/api/resume/download');
const pdf = await download.body();
record('resume download returns a PDF', download.status() === 200 && pdf.subarray(0, 4).toString() === '%PDF', `${download.status()} · ${Math.round(pdf.length / 1024)} KB`);
record('resume is served as an attachment', (download.headers()['content-disposition'] ?? '').includes('attachment'));

/* ── admin sign-in ─────────────────────────────────────────────────── */
console.log('\n── Admin ─────────────────────────────────────────────────');
await page.goto(BASE + '/admin', { waitUntil: 'load', timeout: 45_000 });
await page.waitForTimeout(500);
record('unauthenticated /admin redirects to login', page.url().includes('/admin/login'), page.url().split('/admin')[1] ?? '');

await page.fill('#email, input[name="email"]', EMAIL);
await page.fill('#password, input[name="password"]', PASSWORD);
await Promise.all([page.waitForURL(/\/admin(?!\/login)/, { timeout: 30_000 }).catch(() => {}), page.click('button[type="submit"]')]);
await page.waitForTimeout(1200);
const signedIn = !page.url().includes('/login');
record('login succeeds with the production password', signedIn, page.url());
if (signedIn) {
  await page.screenshot({ path: `${OUT}/live-admin.png`, fullPage: true });
  const stats = await page.locator('body').innerText();
  record('overview shows analytics', /visitor|view|message|project/i.test(stats));
  await page.goto(BASE + '/admin/projects', { waitUntil: 'load', timeout: 45_000 });
  await page.waitForTimeout(800);
  const list = await page.locator('body').innerText();
  record('CMS lists all three projects', ['Superstore', 'Amazon', 'Netflix'].every((t) => list.includes(t)));
  await page.screenshot({ path: `${OUT}/live-admin-projects.png`, fullPage: true });
}

/* ── console hygiene ───────────────────────────────────────────────── */
console.log('\n── Console hygiene ───────────────────────────────────────');
const realErrors = consoleErrors.filter((e) => !/analytics|favicon|Download the React DevTools/i.test(e));
record('no console errors across visited pages', realErrors.length === 0, realErrors.slice(0, 3).join(' | '));
record('no uncaught page errors', pageErrors.length === 0, pageErrors.slice(0, 2).join(' | '));

await browser.close();

const failed = results.filter((r) => !r.pass);
console.log(`\n══════════════════════════════════════════════════════════`);
console.log(`  PASS ${results.length - failed.length}   FAIL ${failed.length}   (${OUT}/)`);
if (failed.length) {
  console.log('\nFailures:');
  for (const f of failed) console.log(`  · ${f.label}${f.detail ? ` — ${f.detail}` : ''}`);
  process.exitCode = 1;
}
