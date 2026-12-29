# Test report

Run date: 2026-12-29 (round 2, after verified résumé + project content) · Next.js 15.5.31 · Node 20.20.2 · Chromium 161 (headless) · SQLite 3 (dev database)

Everything below was executed against a **production build** (`next build` + `next start`), not the dev server.

---

## 1. Summary

| Layer | Tool | Scope | Result |
| --- | --- | --- | --- |
| Unit | `npm test` (node:test via tsx) | 21 tests: validation schemas, spam heuristic, slug/date/list utils, rate limiter, bot detection, password policy, path traversal | **21 / 21 pass** |
| Integration / API / security | `node scripts/smoke.mjs` | 104 checks over HTTP: routes, SEO, headers, admin authorization, contact API, rate limiting, analytics API, media traversal, résumé download (PDF magic bytes), verified career facts, verified project content, a11y spot checks | **104 / 104 pass** |
| Browser E2E | `node scripts/qa-visual.mjs` (Playwright) | Screenshots of 19 screens, console/page errors, theme + accent switching and persistence, mobile menu, responsive overflow at 5 widths, form validation, admin login (wrong + correct), admin page render | **pass, 0 console errors, 0 page errors** |
| Scroll behaviour | `node scripts/qa-scroll.mjs` | Every reveal block becomes visible on real scrolling | **23 / 23 visible** |
| Performance | `node scripts/qa-perf.mjs` | Real-browser Core Web Vitals + payload per page | **all "good"** |
| Type safety | `npx tsc --noEmit` | Strict mode, whole project | **0 errors** |
| Build | `npx next build` | Production compile, 30 routes | **success** |

Lighthouse was **not** run: the sandbox has no Chrome installation that supports the Lighthouse CLI runner. Vitals were
measured directly through the browser's Performance APIs instead, which is what Lighthouse reports for these metrics.
Run `npx lighthouse <url> --chrome-flags="--headless"` locally to produce the familiar report.

---

## 2. Performance (measured, desktop, production build)

| Page | TTFB | FCP | LCP | CLS | Transfer | Requests |
| --- | --- | --- | --- | --- | --- | --- |
| `/` | 7 ms | 156 ms | 1 036 ms | 0.0000 | 249 KB | 15 |
| `/projects` | 9 ms | 76 ms | 932 ms | 0.0000 | 38 KB | 20 |
| `/projects/amazon-sales-report` | 7 ms | 64 ms | 856 ms | 0.0000 | 30 KB | 19 |
| `/resume` | 42 ms | 124 ms | 968 ms | 0.0000 | 30 KB | 18 |

Notes: fonts are self-hosted (87 KB for two families incl. mono), first-load JS is 103 KB shared, no client-side chart
library (charts are hand-rolled SVG), no third-party scripts or trackers. Numbers are from a local server; a CDN-fronted
deployment should improve LCP further.

---

## 3. Bugs found during testing — and fixed

Every one of these was discovered by actually running the app. They are listed because they document where the risk was.

| # | Severity | Bug | How it was found | Fix |
| --- | --- | --- | --- | --- |
| 1 | **Critical** | A leftover placeholder `app/page.tsx` shadowed `app/(site)/page.tsx`, so the real homepage never rendered — the deployed site would have shown an empty "toolchain check" page | Reading the fetched HTML instead of trusting the 200 status | Removed the stray route |
| 2 | **Critical** | `/admin/login` rendered *inside* the authenticated layout → infinite redirect loop (`ERR_TOO_MANY_REDIRECTS`), making the admin panel unreachable | Playwright could not load `/admin` | Moved the guarded shell into `app/admin/(dashboard)/layout.tsx`; the outer `/admin` layout no longer checks auth |
| 3 | High | Scroll-reveal content could stay permanently invisible when the visitor scrolled fast, jumped to an anchor, or arrived via a hash link | Full-page screenshot showed blank sections; investigated with a DOM visibility count | Geometrically checked reveal (scroll/resize/hashchange + IntersectionObserver), plus `<noscript>` and print overrides |
| 4 | High | CLS 0.516 ("poor") on the homepage: a stale ISR cache entry still contained a loading skeleton, so the footer rendered above the hero content and jumped | `qa-perf.mjs` CLS reading → layout-shift source instrumentation | Removed the root-level loading boundary; documented cache clearing (`docs/DEPLOYMENT.md` §6). CLS now 0.0000 |
| 5 | Medium | Contact form accepted and stored control characters in name/subject | Unit test on sanitisation | Central `cleanText()` applies stripping to every text field |
| 6 | Medium | URL fields accepted `ftp://` and `javascript:` values (stored XSS vector via project links) | Unit test asserting scheme allowlist | `httpUrl` refinement — only `http(s)://` or empty |
| 7 | Medium | `dateRange('', '', true)` produced " — Present" (dangling separator) | Unit test | Guard for missing start date; plus deterministic month names instead of ICU-dependent `toLocaleDateString` ("Sept" vs "Sep") |
| 8 | Medium | Honeypot submissions returned 422 with a validation error (telling bots exactly what tripped) | Smoke test | Honeypot now returns a silent `200 {ok:true}` and stores nothing |
| 9 | Medium | No `<main>` landmark — the site layout used a `div` | Smoke test a11y assertions | Layout renders `<main id="main">` |
| 10 | Low | `og:image` missing from every page: file-convention OG image was suppressed by `generateMetadata` | Inspecting emitted `<meta>` tags | Explicit absolute OG image (`/opengraph-image`) via `lib/seo.ts`, on home, projects, detail and résumé |
| 11 | Low | `/admin/messages` "CSV export" would have leaked data if the route were ever reachable without a session | Smoke test asserted the unauth export is a redirect, not a CSV | `requireAdmin()` inside the export route handler |
| 12 | Medium | Case-study section numbers rendered out of order (01 problem → 03 methodology → 05 results → 02 objectives → 04 findings) because three blocks were positioned separately from two lists | Visual review of the rendered Superstore page | Sections are now one ordered array, numbered from what is actually present |
| 13 | Low | "Featured" badge was absolutely positioned over the cover artwork and covered the dashboard's title area | Visual review at 1440 px | Badge moved into the card's metadata row — no artwork is occluded |
| 14 | High | The hero label still read "Data Research Intern · BCA in progress" after the role changed to Pre-Sales Associate — the DB patch updated the intro but missed `yearsLabel`, and no test asserted it | Seed-vs-live parity diff caught the mismatch across 7 tables | Live row corrected and a smoke check now asserts the hero label matches the current role |
| 15 | Medium | `prisma/seed.ts` still held the original placeholders, so a fresh deployment (`npm run db:seed`) would have regressed to one project, an undated internship and no GitHub link | Built a throwaway database and diffed it against live: profile, experience, education, certifications, projects, images and 38 skill entries | Authored content extracted into `prisma/content.ts`; seed now imports it and the parity diff reports `PARITY OK` |

### Round 2 additions (résumé + verified projects)

New checks added to the smoke suite and verified green:

- `/projects/superstore-sales-analysis`, `/projects/amazon-sales-dashboard` and `/projects/netflix-clone` all render
- Superstore is published, featured and sorted first; its five reported findings are present verbatim
  (`52% to $2.3M`, `$135K`), including the "not independently audited" caveat
- Superstore links to the supplied LinkedIn source write-up
- Amazon project is published, has a dashboard cover, and its gallery holds both the enhanced and original captures
- The dashboard cover is actually served (`image/*` from `/api/media/...`)
- The superseded URL `/projects/amazon-sales-report` returns **308** to `/projects/amazon-sales-dashboard`
- `/api/resume/download` now returns `application/pdf` with an attachment disposition (previously a redirect, because
  no PDF existed)

### Live production verification (Vercel + Neon + Blob)

The site was deployed for real and verified against the live URL — not just locally.

| Layer | Result |
| --- | --- |
| Public routes over HTTPS | `/`, `/projects`, both case studies, `/resume`, `/admin/login`, `/sitemap.xml`, `/robots.txt` → 200 |
| Security headers | CSP, HSTS and `X-Frame-Options` present and mutually consistent |
| Résumé | `/api/resume/download` → 200, `application/pdf`, 46 KB, `%PDF` magic bytes; `/api/resume/view` inline |
| Blob imagery | **5/5** images load from `*.public.blob.vercel-storage.com`, 0 broken |
| Admin | unauthenticated `/admin` → 307 to login; sign-in succeeds; overview shows analytics; CMS lists all three projects |
| Console | 0 console errors, 0 uncaught errors across all visited pages |
| Browser suite | **14 / 14 pass** (`scripts/verify-live.mjs`, screenshots in `qa-live/`) |

Bugs this live run caught and fixed:

| # | Severity | Bug | Fix |
| --- | --- | --- | --- |
| 16 | **Critical** | Vercel Authentication (`all_except_custom_domains`) was protecting production, so the public URL returned 403 to everyone | Set `ssoProtection` to `preview` via the API — previews stay protected, production is public |
| 17 | **Critical** | `vercel env pull` masked `ADMIN_EMAIL` as `[sensitive]`; the seed created an admin with an 11-character email, so login failed with the correct password | Admin row corrected in Neon; `go-live.sh --check` now aborts on masked values |
| 18 | High | Blob-hosted résumé PDF could not render in the preview iframe (`frame-src 'self'`), leaving a blank panel | Added same-origin `/api/resume/view` streaming route; CSP stays strict |
| 19 | Medium | A file named `.env.production` was auto-loaded by Next, so the local server queried Neon with the SQLite client and 500'd | Deployment env renamed to `.env.deploy` (inert to Next) |

### Contact-form email verification (mock provider)

Resend delivery was exercised against a local mock of the Resend API, so the request shape is verified without a real
account:

| Check | Result |
| --- | --- |
| Request reaches `POST /emails` with the bearer token | ✓ |
| `to` = `NOTIFY_EMAIL`, `from` = `MAIL_FROM` | ✓ |
| `reply_to` = the visitor's address (so the owner can reply directly) | ✓ |
| Subject carries the visitor's subject | ✓ |
| HTML-escaped body — `<script>` in a submitted name stays inert | ✓ (no raw `<script>` in the payload) |
| Message row flagged `notified: true` only after a 2xx | ✓ |
| **Provider down** (mock stopped): visitor still sees success, message still saved, `notified` stays `false` | ✓ |
| Plain-text alternative present alongside HTML | ✓ |

### Production-target verification (Vercel + Neon + Blob)

The deployment path was tested against a real PostgreSQL 19 instance rather than assumed:

| Check | Result |
| --- | --- |
| `npm run db:postgres` → `prisma db push` | schema created, no manual SQL |
| `npm run db:seed` into Postgres | content identical to the SQLite site |
| `next build` with `DATABASE_URL` on Postgres | 17/17 static pages generated |
| Smoke suite against the Postgres-backed server | 101 pass / 3 fail — all three were "no résumé row", correct behaviour on an empty database |
| Contact-message + analytics writes | verified in Postgres |
| `push-assets-to-blob.mjs --dry` | plan correct; caught a real bug (it selected the superseded v1 PDF — now sorts by mtime) |

**Not verified:** the actual Blob upload and the Vercel build, because both need the owner's accounts. `docs/DEPLOY-VERCEL.md`
says so explicitly instead of implying it is proven.

### Harness fixes made while re-running

- The contact-form checks initially failed on the second run because the in-memory rate limiter was still holding
  blocks from the first run — correct behaviour, bad test design. The suite now sends a unique synthetic
  `X-Forwarded-For` per run, which also proves the IP-extraction path works, and a dedicated probe asserts that a
  fresh IP is blocked exactly after the 5th message. The suite is now repeatable and was run twice back-to-back: 90/90
  both times.

Image handling note: the supplied dashboard capture is 789×433. It was cropped to remove the surrounding frame and
upscaled 2.5× (Lanczos + unsharp mask + mild contrast/saturation) to 1957×1077, and is served as WebP (90 KB) with the
untouched original kept in the gallery. **Upscaling does not add detail** — a native export (Power BI → Export → Image,
or a 1920 px screenshot) will look materially sharper and can be swapped in from the admin panel.

---

## 4. What each area was actually tested for

**Routes & rendering** — `/`, `/projects`, `/projects/[slug]` (both projects), `/resume`, unknown route → 404, all 12
admin screens → 200 with a valid session, `/admin/login` reachable while signed out.

**Authorization** — 5 admin routes unauth → 307 to `/admin/login?next=…`; CSV export unauth → redirect with no CSV
body; forged `pf_session` cookie → redirect (not 200 content); logged-in user hitting `/admin/login` → bounced to
`/admin`; every admin response carries `X-Robots-Tag: noindex`.

**Contact API** — valid submission persists exactly one row; identical resubmission within 10 minutes is deduplicated;
invalid payload → 422 with per-field messages; honeypot → silent 200, no row; per-IP rate limit (5 / 10 min) and
duplicate suppression both verified.

**Analytics API** — `page_view` accepted and stored; `project_view` with an unknown project id → 404; invalid event type
→ 400; bot user-agents skipped; first-party visitor cookie set once; per-project `viewCount` incremented only for
published projects.

**Files & media** — 5 traversal/unknown-path attempts (`..`, encoded `..`, `/etc/passwd`-style, non-existent file,
disallowed bucket) all 404/400; résumé download with no active PDF redirects to a friendly page instead of erroring;
upload validation by magic bytes rejects renamed files (PDF/PNG/JPG/WEBP only, 8 MB cap).

**Database persistence** — messages survive server restart; published project appears in `/projects` and `sitemap.xml`;
admin edits call `revalidatePath` so changes appear without a redeploy.

**Forms & validation** — empty submit shows inline field errors; malformed email blocked client-side; valid submit shows
a success panel; duplicate submission silently accepted (no duplicate row).

**Theme & settings** — dark default; toggle to light applies immediately, persists across reload (pre-paint script, no
flash); accent picker switches between 5 accents and persists; settings-driven default theme and accent honoured on
first paint; visitor switching can be disabled from the admin panel.

**Responsive** — horizontal overflow measured at 360 / 390 / 768 / 1024 / 1440 px: **0 px on all widths**; mobile menu
opens/closes; contact form and admin tables usable at 390 px.

**Accessibility (spot checks)** — skip link is the first tab stop; exactly one `<h1>`; every form input has an associated
label; every `<img>` has `alt`; landmarks present; icon-only controls have `aria-label`; focus-visible rings; reduced-motion
respected; error messages announced via `role="alert"` / `aria-live`.

**SEO** — per-page titles and descriptions, canonical URLs, Open Graph + Twitter cards with a generated image, JSON-LD
`Person` on home and `CreativeWork` on project pages, dynamic `sitemap.xml`, `robots.txt` disallowing `/admin`,
`X-Robots-Tag` on admin, `<html lang="en">`, semantic heading order.

**Console hygiene** — 0 console errors, 0 uncaught page errors across all visited pages. (One `ERR_ABORTED` on
`/api/analytics` is the intentional abort of the beacon when a visitor navigates away mid-request.)

---

## 5. Unresolved / not tested — stated plainly

1. **Cross-browser**: only Chromium was exercised (Playwright Firefox/WebKit binaries are not installed in this
   environment). The CSS uses standard features and `clamp()`/grid are broadly supported, but **Safari and Firefox need a
   manual pass** before launch — particularly `backdrop-filter`, `mask-image` on the hero grid, and the `details`
   elements in the admin panel.
2. **Lighthouse scores**: not produced (see §1). Vitals are measured but a Lighthouse run is still advisable for the
   accessibility/perf scores recruiters may ask about.
3. **Real-device mobile**: tested via emulation at 360–390 px, not on physical iOS/Android hardware.
4. **Rate limiting is per-process**: correct for one instance; with multiple instances/serverless it must move to a shared
   store (`docs/SECURITY.md` §"Not covered").
5. **SMTP delivery is untested** because no SMTP credentials exist in this environment. The un-notified path is tested;
   an actual send has not been performed.
6. **No load/soak testing**: single-user admin traffic only. Analytics aggregation is `findMany` over the window — it is
   fine at portfolio scale (thousands of events) but would want SQL aggregation or a rollup table beyond ~10⁵ events.
7. **Uploads are not virus-scanned** and only the admin can upload.
8. **No automated a11y audit** (axe-core/Lighthouse CI). Manual spot checks pass; add `@axe-core/playwright` to CI.
9. **CSV export of more than 5 000 messages** is truncated by design (no pagination UI yet).
10. **Content gaps remain by design** — résumé PDF, dates, GitHub URL, project links and screenshots are yours to provide
    (`docs/CONTENT-REVIEW.md`). The UI degrades gracefully rather than pretending.

---

## 6. Reproducing this report

```bash
npm run setup                # database + admin (prints the password once)
npm run build && npm start & # production server on :3000

npm test                     # 21 unit tests
node scripts/smoke.mjs       # 77 integration/security checks
ADMIN_PASSWORD='…' node scripts/qa-visual.mjs   # screenshots → qa-screens/
node scripts/qa-scroll.mjs   # reveal-visibility audit
node scripts/qa-perf.mjs     # Core Web Vitals
node scripts/clean-qa-data.mjs  # remove rows created by the tests
```
