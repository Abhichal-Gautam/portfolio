/**
 * Measures real browser performance for the key pages:
 * FCP, LCP, CLS, DOM size, JS/CSS/image transfer weight.
 * Run: node scripts/qa-perf.mjs
 */
import { chromium } from 'playwright';

const BASE = process.env.BASE ?? 'http://127.0.0.1:3000';
const PAGES = ['/', '/projects', '/projects/superstore-sales-analysis', '/resume'];

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });

for (const path of PAGES) {
  const page = await context.newPage();
  const bytes = { total: 0, js: 0, css: 0, img: 0, font: 0 };
  page.on('response', async (response) => {
    try {
      const headers = response.headers();
      const length = Number(headers['content-length'] ?? 0);
      if (!length) return;
      const type = headers['content-type'] ?? '';
      bytes.total += length;
      if (type.includes('javascript')) bytes.js += length;
      else if (type.includes('css')) bytes.css += length;
      else if (type.startsWith('image/')) bytes.img += length;
      else if (type.includes('font')) bytes.font += length;
    } catch {}
  });

  const started = Date.now();
  await page.goto(BASE + path, { waitUntil: 'load' });
  const loadMs = Date.now() - started;
  await page.waitForTimeout(1200);

  const metrics = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const nav = performance.getEntriesByType('navigation')[0];
        const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null;
        const resources = performance.getEntriesByType('resource');
        const observerData = { lcp: null, cls: 0 };
        try {
          new PerformanceObserver((list) => {
            const entries = list.getEntries();
            observerData.lcp = entries[entries.length - 1].startTime;
          }).observe({ type: 'largest-contentful-paint', buffered: true });
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) if (!entry.hadRecentInput) observerData.cls += entry.value;
          }).observe({ type: 'layout-shift', buffered: true });
        } catch {}
        setTimeout(
          () =>
            resolve({
              ttfb: nav?.responseStart ?? null,
              fcp,
              lcp: observerData.lcp,
              cls: observerData.cls,
              domNodes: document.querySelectorAll('*').length,
              requests: resources.length + 1,
              transferKB: Math.round((nav?.transferSize ?? 0) + resources.reduce((sum, r) => sum + (r.transferSize || 0), 0)) / 1024,
            }),
          600,
        );
      }),
  );

  const rating = (value, good, ok) => (value === null ? 'n/a' : value <= good ? 'good' : value <= ok ? 'needs work' : 'poor');
  console.log(`\n${path}`);
  console.log(`  TTFB   ${Math.round(metrics.ttfb ?? 0)} ms   ${rating(metrics.ttfb, 800, 1800)}`);
  console.log(`  FCP    ${Math.round(metrics.fcp ?? 0)} ms   ${rating(metrics.fcp, 1800, 3000)}`);
  console.log(`  LCP    ${Math.round(metrics.lcp ?? 0)} ms   ${rating(metrics.lcp, 2500, 4000)}`);
  console.log(`  CLS    ${(metrics.cls ?? 0).toFixed(4)}      ${rating(metrics.cls, 0.1, 0.25)}`);
  console.log(`  load   ${loadMs} ms · DOM ${metrics.domNodes} nodes · ${metrics.requests} requests · ${Math.round(metrics.transferKB)} KB transferred`);
  console.log(
    `  bytes  js ${(bytes.js / 1024).toFixed(0)} KB · css ${(bytes.css / 1024).toFixed(0)} KB · img ${(bytes.img / 1024).toFixed(0)} KB · font ${(bytes.font / 1024).toFixed(0)} KB`,
  );
  await page.close();
}

await browser.close();
