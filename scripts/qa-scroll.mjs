import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const BASE = process.env.BASE ?? 'http://127.0.0.1:3000';
const OUT = 'qa-screens';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(BASE + '/', { waitUntil: 'load' });
await page.waitForTimeout(800);

const sections = ['about', 'skills', 'experience', 'work', 'education', 'resume', 'contact'];
const report = [];
for (const id of sections) {
  const el = page.locator(`#${id}`);
  if ((await el.count()) === 0) { report.push(`${id}: MISSING`); continue; }
  await el.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1100);
  // measure how much content inside the section is actually painted
  const visibleCount = await page.locator(`#${id} .reveal.is-visible`).count();
  const totalReveals = await page.locator(`#${id} .reveal`).count();
  report.push(`${id}: ${visibleCount}/${totalReveals} reveal blocks visible`);
  await page.screenshot({ path: `${OUT}/section-${id}.png` });
}

// honest full-page capture: neutralise transitions, then shoot
await page.addStyleTag({ content: '.reveal{opacity:1 !important;transform:none !important;transition:none !important}' });
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/home-full-dark.png`, fullPage: true });
await page.getByRole('button', { name: /switch to light theme/i }).first().click();
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/home-full-light.png`, fullPage: true });

console.log(report.join('\n'));
await browser.close();
