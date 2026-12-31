# Site status

> Generated automatically by [`.github/workflows/daily-status.yml`](../.github/workflows/daily-status.yml)
> — probes the live deployment, asserts what a visitor would notice, and appends a row to
> [`docs/status/history.csv`](docs/status/history.csv). Nothing here is hand-written.

| | |
| --- | --- |
| **Checked** | 31 Dec 2026, 11:30 pm IST |
| **Target** | <https://abhichal-portfolio.vercel.app> |
| **Verdict** | ✅ All routes healthy |
| **Healthy routes** | 7 / 7 |
| **Average TTFB** | 605 ms |

## Routes

| | Path | Status | TTFB | Total | Size |
| --- | --- | --- | --- | --- | --- |
| ✅ | `/` | 200 | 198 ms | 206 ms | 165 KB |
| ✅ | `/projects` | 200 | 94 ms | 95 ms | 52.4 KB |
| ✅ | `/projects/superstore-sales-analysis` | 200 | 110 ms | 112 ms | 82.4 KB |
| ✅ | `/resume` | 200 | 2555 ms | 2571 ms | 45.2 KB |
| ✅ | `/api/resume/view` | 200 | 1037 ms | 1040 ms | 46.0 KB |
| ✅ | `/sitemap.xml` | 200 | 133 ms | 134 ms | 1.0 KB |
| ✅ | `/robots.txt` | 200 | 111 ms | 111 ms | 0.2 KB |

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
| 2026-12-31 | "31 Dec 2026, 11:30 pm" | 7 | 7 | 605 |
| 2026-12-30 | "30 Dec 2026, 11:23 pm" | 7 | 7 | 374 |
| 2026-12-29 | "30 Dec 2026, 1:48 am" | 7 | 7 | 662 |
| 2026-12-29 | "30 Dec 2026, 1:33 am" | 7 | 7 | 435 |
| 2026-12-29 | "30 Dec 2026, 1:24 am" | 7 | 7 | 702 |
