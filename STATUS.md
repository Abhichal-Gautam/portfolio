# Site status

> Generated automatically by [`.github/workflows/daily-status.yml`](../.github/workflows/daily-status.yml)
> — probes the live deployment, asserts what a visitor would notice, and appends a row to
> [`docs/status/history.csv`](docs/status/history.csv). Nothing here is hand-written.

| | |
| --- | --- |
| **Checked** | 30 Dec 2026, 1:24 am IST |
| **Target** | <https://abhichal-portfolio.vercel.app> |
| **Verdict** | ✅ All routes healthy |
| **Healthy routes** | 7 / 7 |
| **Average TTFB** | 702 ms |

## Routes

| | Path | Status | TTFB | Total | Size |
| --- | --- | --- | --- | --- | --- |
| ✅ | `/` | 200 | 241 ms | 249 ms | 166 KB |
| ✅ | `/projects` | 200 | 228 ms | 230 ms | 54.7 KB |
| ✅ | `/projects/superstore-sales-analysis` | 200 | 216 ms | 218 ms | 83.0 KB |
| ✅ | `/resume` | 200 | 2622 ms | 2678 ms | 45.3 KB |
| ✅ | `/api/resume/view` | 200 | 1084 ms | 1197 ms | 46.0 KB |
| ✅ | `/sitemap.xml` | 200 | 311 ms | 312 ms | 1.0 KB |
| ✅ | `/robots.txt` | 200 | 214 ms | 215 ms | 0.2 KB |

## Content assertions

- ✅ **Home** — ✓ contains “turns messy data into” · ✓ contains “Abhichal Gautam”
- ✅ **Projects archive** — ✓ contains “Superstore” · ✓ contains “Amazon”
- ✅ **Case study** — ✓ contains “Superstore”
- ✅ **Resume page** — ✓ contains “Resume”
- ✅ **Resume PDF (inline)** — ✓ is a real PDF
- ✅ **Sitemap** — ✓ contains “<urlset”
- ✅ **Robots** — ✓ contains “Sitemap”

## Recent history

| Date (UTC) | Checked (IST) | Healthy | Avg TTFB (ms) |
| --- | --- | --- | --- |
| 2026-12-29 | "30 Dec 2026, 1:24 am" | 7 | 7 | 702 |
