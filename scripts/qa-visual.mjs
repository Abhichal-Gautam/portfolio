/**
 * Visual + browser QA: screenshots, console errors, responsive checks, theme switching,
 * admin login flow, form validation, and basic a11y assertions.
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:3000';
const OUT = 'qa-screens';
mkdirSync(OUT, { recursive: true });

const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];
const notes = [];

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(`${page.url()} :: ${msg.text().slice(0, 200)}`);
});
page.on('pageerror', (err) => pageErrors.push(`${page.url()} :: ${err.message.slice(0, 200)}`));
page.on('requestfailed', (req) => {
  const url = req.url();
  if (!url.includes('favicon')) failedRequests.push(`${url} (${req.failure()?.errorText})`);
});

async function visit(path, name, options = {}) {
  await page.goto(BASE + path, { waitUntil: 'load', timeout: 45000 });
  await page.waitForTimeout(700);
  if (options.scroll !== false) {
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(500);
  }
  if (name) {
    // full-page captures resize the viewport, which can outrun the reveal transitions —
    // neutralise them for the screenshot only (never in the app itself).
    if (options.fullPage) {
      await page.addStyleTag({ content: '.reveal{opacity:1 !important;transform:none !important;transition:none !important}' });
      await page.waitForTimeout(250);
    }
    await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: options.fullPage ?? false });
  }
  return page;
}

/* ── desktop screenshots ──────────────────────────────────────────── */
await visit('/', 'home-desktop-dark', { fullPage: true });
await visit('/projects', 'projects-desktop', { fullPage: true });
await visit('/projects/superstore-sales-analysis', 'project-superstore', { fullPage: true });
await visit('/projects/amazon-sales-dashboard', 'project-amazon', { fullPage: true });
await visit('/resume', 'resume');

/* ── theme switching ─────────────────────────────────────────────── */
await visit('/', 'home-desktop-light', { fullPage: true });
const themeBtn = page.getByRole('button', { name: /switch to light theme/i });
if (await themeBtn.count()) {
  await themeBtn.first().click();
  await page.waitForTimeout(600);
  const isLight = !(await page.evaluate(() => document.documentElement.classList.contains('dark')));
  notes.push(`theme toggle → light mode applied: ${isLight}`);
  await page.screenshot({ path: `${OUT}/home-light-after-toggle.png`, fullPage: true });
  // reload to prove the choice persists
  await page.reload({ waitUntil: 'load' });
  const stillLight = !(await page.evaluate(() => document.documentElement.classList.contains('dark')));
  notes.push(`theme persists across reload: ${stillLight}`);
  await page.getByRole('button', { name: /switch to dark theme/i }).first().click();
  await page.waitForTimeout(400);
}

/* ── accent switching ───────────────────────────────────────────── */
const accentBtn = page.getByRole('button', { name: /choose accent colour/i });
if (await accentBtn.count()) {
  await accentBtn.first().click();
  await page.waitForTimeout(300);
  const amber = page.getByRole('menuitemradio', { name: /amber/i });
  if (await amber.count()) {
    await amber.first().click();
    await page.waitForTimeout(500);
    const accent = await page.evaluate(() => document.documentElement.dataset.accent);
    notes.push(`accent switch → ${accent}`);
    await page.screenshot({ path: `${OUT}/home-accent-amber.png`, clip: { x: 0, y: 0, width: 1440, height: 900 } });
    await page.evaluate(() => {
      document.documentElement.dataset.accent = 'teal';
      localStorage.removeItem('pf-accent');
    });
  }
}

/* ── mobile ──────────────────────────────────────────────────────── */
const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
});
const mpage = await mobile.newPage();
await mpage.goto(BASE + '/', { waitUntil: 'load' });
await mpage.waitForTimeout(800);
await mpage.screenshot({ path: `${OUT}/home-mobile.png` });
const menuBtn = mpage.getByRole('button', { name: /open menu/i });
if (await menuBtn.count()) {
  await menuBtn.first().click();
  await mpage.waitForTimeout(500);
  await mpage.screenshot({ path: `${OUT}/home-mobile-menu.png` });
  const navVisible = await mpage.locator('#mobile-nav').isVisible();
  notes.push(`mobile menu opens: ${navVisible}`);
  await mpage.getByRole('button', { name: /close menu/i }).first().click();
}
// horizontal overflow check across widths
for (const width of [360, 390, 768, 1024, 1440]) {
  await mpage.setViewportSize({ width, height: 900 });
  await mpage.waitForTimeout(300);
  const overflow = await mpage.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  notes.push(`horizontal overflow @${width}px: ${overflow}px`);
}
await mpage.locator('#contact').scrollIntoViewIfNeeded();
await mpage.waitForTimeout(600);
await mpage.screenshot({ path: `${OUT}/contact-mobile.png` });
await mobile.close();

/* ── contact form validation ────────────────────────────────────── */
await visit('/', null, { scroll: false });
await page.locator('#cf-message').scrollIntoViewIfNeeded();
await page.getByRole('button', { name: /send message/i }).click();
await page.waitForTimeout(600);
const nameError = await page.locator('#cf-name-error').count();
notes.push(`empty contact form shows inline errors: ${nameError > 0}`);
await page.fill('#cf-name', 'QA Tester');
await page.fill('#cf-email', 'not-an-email');
await page.fill('#cf-subject', 'Testing validation');
await page.fill('#cf-message', 'This is a browser-level validation check for the contact form.');
await page.getByRole('button', { name: /send message/i }).click();
await page.waitForTimeout(700);
const emailError = await page.locator('#cf-email-error').count();
notes.push(`invalid email blocked client-side: ${emailError > 0}`);
await page.fill('#cf-email', 'qa@example.com');
await page.getByRole('button', { name: /send message/i }).click();
await page.waitForTimeout(2000);
const success = await page.getByText(/message received/i).count();
notes.push(`valid submission shows success state: ${success > 0}`);
await page.screenshot({ path: `${OUT}/contact-success.png` });

/* ── keyboard navigation ────────────────────────────────────────── */
await visit('/', null, { scroll: false });
await page.keyboard.press('Tab');
const firstFocus = await page.evaluate(() => document.activeElement?.textContent?.trim().slice(0, 40));
notes.push(`first tab stop: "${firstFocus}"`);

/* ── admin flow ─────────────────────────────────────────────────── */
const admin = await context.newPage();
await admin.goto(BASE + '/admin', { waitUntil: 'load' });
notes.push(`/admin redirects to: ${new URL(admin.url()).pathname}${new URL(admin.url()).search}`);
await admin.screenshot({ path: `${OUT}/admin-login.png` });

await admin.fill('#email', 'abhichal501@gmail.com');
await admin.fill('#password', 'definitely-the-wrong-password');
await admin.getByRole('button', { name: /sign in/i }).click();
await admin.waitForTimeout(1800);
const badLoginMsg = await admin.getByRole('alert').count();
notes.push(`wrong password shows an error: ${badLoginMsg > 0}`);
await admin.screenshot({ path: `${OUT}/admin-login-error.png` });

const password = process.env.ADMIN_PASSWORD;
if (password) {
  await admin.fill('#email', 'abhichal501@gmail.com');
  await admin.fill('#password', password);
  await admin.getByRole('button', { name: /sign in/i }).click();
  await admin.waitForTimeout(2500);
  notes.push(`login lands on: ${new URL(admin.url()).pathname}`);
  await admin.screenshot({ path: `${OUT}/admin-overview.png`, fullPage: true });
  for (const [path, name] of [
    ['/admin/projects', 'admin-projects'],
    ['/admin/skills', 'admin-skills'],
    ['/admin/settings', 'admin-settings'],
    ['/admin/analytics', 'admin-analytics'],
    ['/admin/messages', 'admin-messages'],
  ]) {
    await admin.goto(BASE + path, { waitUntil: 'load' });
    await admin.waitForTimeout(500);
    await admin.screenshot({ path: `${OUT}/${name}.png` });
  }
}
await admin.close();

/* ── report ─────────────────────────────────────────────────────── */
await browser.close();
console.log('\n── notes ──');
for (const note of notes) console.log('  ·', note);
console.log('\n── console errors ──');
console.log(consoleErrors.length ? consoleErrors.join('\n') : '  none');
console.log('\n── page errors ──');
console.log(pageErrors.length ? pageErrors.join('\n') : '  none');
console.log('\n── failed requests ──');
console.log(failedRequests.length ? [...new Set(failedRequests)].join('\n') : '  none');
