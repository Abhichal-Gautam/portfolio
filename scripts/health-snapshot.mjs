#!/usr/bin/env node
/**
 * Daily site health snapshot.
 *
 * Probes the deployed site, asserts the things a visitor would notice, and writes:
 *   1. STATUS.md                 — a human-readable snapshot (rewritten every run)
 *   2. docs/status/history.csv   — one appended row per run, so the trend survives
 *
 * Designed to run in GitHub Actions with zero dependencies (Node 20+ global fetch).
 *
 *   node scripts/health-snapshot.mjs
 *
 * Env:
 *   BASE           site to probe        (default https://abhichal-portfolio.vercel.app)
 *   SCHEDULE_END   last UTC day to act  (default unset = always run)
 *   STRICT=1       exit 1 when unhealthy (default: always exit 0)
 */

import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const BASE = process.env.BASE || 'https://abhichal-portfolio.vercel.app';
const SCHEDULE_END = process.env.SCHEDULE_END || '';
const STRICT = process.env.STRICT === '1';

const ROUTES = [
  { path: '/', expect: ['turns messy data into', 'Abhichal Gautam'], label: 'Home' },
  { path: '/projects', expect: ['Superstore', 'Amazon'], label: 'Projects archive' },
  { path: '/projects/superstore-sales-analysis', expect: ['Superstore'], label: 'Case study' },
  { path: '/resume', expect: ['Resume'], label: 'Resume page' },
  { path: '/api/resume/view', type: 'pdf', label: 'Resume PDF (inline)' },
  { path: '/sitemap.xml', expect: ['<urlset'], label: 'Sitemap' },
  { path: '/robots.txt', expect: ['Sitemap'], label: 'Robots' },
];

const now = new Date();
const isoDate = now.toISOString().slice(0, 10);

// ── window guard ────────────────────────────────────────────────────────────
if (SCHEDULE_END && isoDate > SCHEDULE_END) {
  console.log(`Window closed on ${SCHEDULE_END} (today is ${isoDate}) — nothing to do.`);
  process.exit(0);
}

const ist = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  dateStyle: 'medium',
  timeStyle: 'short',
}).format(now);

async function probe(route) {
  const url = `${BASE}${route.path}`;
  const started = performance.now();
  let ttfb = null;
  try {
    const response = await fetch(url, {
      redirect: 'manual',
      headers: { 'user-agent': 'portfolio-status-bot (+github actions)' },
      signal: AbortSignal.timeout(20_000),
    });
    ttfb = Math.round(performance.now() - started);
    const body = Buffer.from(await response.arrayBuffer());
    const total = Math.round(performance.now() - started);
    const text = route.type === 'pdf' ? '' : body.subarray(0, 40_000).toString('utf8');

    const checks = [];
    if (route.type === 'pdf') {
      checks.push({ ok: body.subarray(0, 4).toString('latin1') === '%PDF', label: 'is a real PDF' });
    }
    for (const needle of route.expect ?? []) {
      checks.push({ ok: text.includes(needle), label: `contains “${needle}”` });
    }
    const statusOk = response.status >= 200 && response.status < 300;

    return {
      label: route.label,
      path: route.path,
      status: response.status,
      ok: statusOk && checks.every((c) => c.ok),
      ttfb,
      total,
      size: body.length,
      type: response.headers.get('content-type') ?? '—',
      checks,
    };
  } catch (error) {
    return {
      label: route.label,
      path: route.path,
      status: 0,
      ok: false,
      ttfb: null,
      total: Math.round(performance.now() - started),
      size: 0,
      type: error instanceof Error ? error.message : 'request failed',
      checks: [],
    };
  }
}

const kb = (bytes) => `${(bytes / 1024).toFixed(bytes > 102_400 ? 0 : 1)} KB`;
const ms = (value) => (value == null ? '—' : `${value} ms`);

const results = [];
for (const route of ROUTES) results.push(await probe(route));

const healthy = results.filter((r) => r.ok).length;
const verdict = healthy === results.length ? '✅ All routes healthy' : healthy === 0 ? '🔴 Site unreachable' : `⚠️ ${results.length - healthy} route(s) degraded`;
const avgTtfb = Math.round(
  results.filter((r) => r.ttfb != null).reduce((sum, r) => sum + r.ttfb, 0) /
    Math.max(1, results.filter((r) => r.ttfb != null).length),
);

// ── history ─────────────────────────────────────────────────────────────────
const HISTORY = join('docs', 'status', 'history.csv');
mkdirSync(dirname(HISTORY), { recursive: true });
if (!existsSync(HISTORY)) {
  writeFileSync(HISTORY, 'date_utc,checked_ist,healthy_routes,total_routes,avg_ttfb_ms,verdict\n');
}
const unclean = results.filter((r) => !r.ok).map((r) => r.path).join(' ');
appendFileSync(
  HISTORY,
  `${isoDate},"${ist}",${healthy},${results.length},${avgTtfb},"${verdict}${unclean ? `: ${unclean}` : ''}"\n`,
);

// ── STATUS.md ───────────────────────────────────────────────────────────────
const historyRows = readFileSync(HISTORY, 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .slice(-10)
  .map((line) => {
    const cells = line.match(/(".*?"|[^,]+)/g) ?? [];
    return `| ${cells[0]} | ${cells.slice(1, 5).join(' | ')} |`;
  })
  .reverse();

const routeRows = results.map(
  (r) =>
    `| ${r.ok ? '✅' : '❌'} | \`${r.path}\` | ${r.status || '—'} | ${ms(r.ttfb)} | ${ms(r.total)} | ${r.size ? kb(r.size) : '—'} |`,
);

const detail = results
  .filter((r) => r.checks.length)
  .map((r) => `- ${r.ok ? '✅' : '⚠️'} **${r.label}** — ${r.checks.map((c) => `${c.ok ? '✓' : '✗'} ${c.label}`).join(' · ')}`)
  .join('\n');

const status = `# Site status

> Generated automatically by [\`.github/workflows/daily-status.yml\`](../.github/workflows/daily-status.yml)
> — probes the live deployment, asserts what a visitor would notice, and appends a row to
> [\`docs/status/history.csv\`](docs/status/history.csv). Nothing here is hand-written.

| | |
| --- | --- |
| **Checked** | ${ist} IST |
| **Target** | <${BASE}> |
| **Verdict** | ${verdict} |
| **Healthy routes** | ${healthy} / ${results.length} |
| **Average TTFB** | ${avgTtfb} ms |

## Routes

| | Path | Status | TTFB | Total | Size |
| --- | --- | --- | --- | --- | --- |
${routeRows.join('\n')}

## Content assertions

${detail || '_No assertions recorded._'}

## Recent history

| Date (UTC) | Checked (IST) | Healthy | Avg TTFB (ms) |
| --- | --- | --- | --- |
${historyRows.join('\n')}
`;

writeFileSync('STATUS.md', status);

console.log(`${verdict} — ${healthy}/${results.length} routes, avg TTFB ${avgTtfb} ms`);
for (const r of results) console.log(`  ${r.ok ? 'ok  ' : 'FAIL'} ${r.path.padEnd(38)} ${r.status} ${ms(r.ttfb)}`);

if (STRICT && healthy !== results.length) process.exit(1);
