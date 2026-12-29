# Abhichal Gautam — Portfolio & Content Platform

**A personal portfolio that is actually a full-stack application.** A public marketing site for data analytics, BI and
dashboard work — every heading, project, skill and file served from a database — plus a session-authenticated admin
panel that runs the whole thing without touching code.

[![Live site](https://img.shields.io/badge/live-abhichal--portfolio.vercel.app-0A7D63?style=for-the-badge)](https://abhichal-portfolio.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Prisma](https://img.shields.io/badge/Prisma-SQLite%20%7C%20PostgreSQL-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io)
[![Tailwind](https://img.shields.io/badge/Tailwind-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Tests](https://img.shields.io/badge/tests-133%20passing-12D6A3?style=flat-square)](#-testing--qa)

![Home — dark theme](docs/screenshots/home-dark.jpg)

---

## Table of contents

- [Why this exists](#-why-this-exists)
- [What is in the box](#-what-is-in-the-box)
- [Screenshots](#-screenshots)
- [Tech stack](#-tech-stack)
- [Architecture](#-architecture)
- [Getting started](#-getting-started)
- [Scripts](#-scripts)
- [Project structure](#-project-structure)
- [Testing & QA](#-testing--qa)
- [Security](#-security)
- [Deployment](#-deployment)
- [Design system](#-design-system)
- [Honesty rules baked into the code](#-honesty-rules-baked-into-the-code)
- [Content status](#-content-status)
- [Documentation](#-documentation)
- [Not built on purpose](#-not-built-on-purpose)

---

## 🎯 Why this exists

Most portfolio sites are a static page with text hard-coded into JSX. This one is the opposite: the site is a thin
render layer over a real content model, because the person using it *is* a data person — the CMS is the proof of the
craft, not just the hosting bill.

Three rules shaped every decision:

1. **Nothing is invented.** No fabricated employment dates, no fake metrics, no skill percentages that look like they
   came from a survey. If a number is not verified, the field stays empty and the UI says so.
2. **Nothing is a screenshot.** Everything an admin can change is read from PostgreSQL through Prisma at request time.
3. **Nothing claims more than it does.** No "email sent" unless the provider returned 2xx. No "SSO" where there is a
   password. No payment gateway pretending to work.

---

## 📦 What is in the box

### Public site

| Route | Purpose |
| --- | --- |
| `/` | Hero, capability strip, About, Skills, Experience, Projects, Education & Certifications, Resume, Contact |
| `/projects` | Full project archive |
| `/projects/[slug]` | Case study: problem, objectives, methodology, findings, results, gallery, source links |
| `/resume` | Inline PDF viewer + download (always the newest published version) |
| `/404`, `/500` | Custom error states |
| `/sitemap.xml`, `/robots.txt`, `/opengraph-image` | Dynamic SEO surface |

Theme switcher (light / dark / system), five accent palettes, section-level on/off switches, and a first-party
analytics beacon — no third-party trackers, no cookies sold.

### Admin panel (`/admin`)

Session-authenticated, no public access, every mutation recorded in an audit log.

- **Overview** — page views, unique visitors, project views, resume downloads, messages, traffic trend, referrers,
  most-viewed projects, content checklist, activity feed
- **Analytics** — 7 / 30 / 90-day ranges, daily series, top pages, referral sources, devices, project engagement
- **Projects** — create, edit, delete, publish or draft, featured flag, cover + gallery uploads, per-project views
- **Skills** — categories and skills, reorder, optional proficiency (never auto-generated)
- **Experience / Education / Certifications** — full CRUD, visibility toggles, ordering
- **Messages** — search, status and date filters, mark read, archive, delete, CSV export (formula-injection safe)
- **Resume** — upload versions, publish one as live, keep old versions private, per-version download counts
- **Profile** — hero and about copy, interests, social links, portrait
- **Settings** — accent colour, default theme, visitor theming, nav, SEO copy, maintenance mode, analytics toggle,
  password change, active sessions

---

## 📸 Screenshots

| Home — dark | Hero — light theme |
| --- | --- |
| ![Home dark](docs/screenshots/home-dark.jpg) | ![Hero light](docs/screenshots/hero-light.jpg) |

| Projects archive | Case study |
| --- | --- |
| ![Projects](docs/screenshots/projects.jpg) | ![Case study](docs/screenshots/case-study.jpg) |

| Admin — overview | Resume |
| --- | --- |
| ![Admin overview](docs/screenshots/admin-overview.jpg) | ![Resume](docs/screenshots/resume.jpg) |

---

## 🧰 Tech stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Framework | **Next.js 15** (App Router, RSC) | Route Handlers for public APIs, Server Actions for admin mutations |
| Language | **TypeScript**, `strict` | `tsc --noEmit` is part of the build gate |
| UI | **Tailwind CSS** + CSS custom-property tokens | Light/dark/system themes, 5 accent palettes |
| Data | **Prisma ORM** | SQLite for local dev, PostgreSQL in production — one flag to switch |
| Database | **Neon PostgreSQL** (prod), SQLite (dev) | 15 models with PK/FK, indexes, cascade rules |
| Files | **Vercel Blob** (prod), local disk (dev) | Dual storage driver behind one interface |
| Email | **Resend HTTP API** (prod), SMTP fallback | Vercel blocks SMTP egress, so the provider order matters |
| Auth | Custom sessions + `scrypt` hashing | DB-backed sessions, HTTP-only cookies, RBAC, audit log |
| Hosting | **Vercel** | Production public, preview deployments protected |

No component library, no UI kit, no CMS framework — the design system is ~680 lines of tokens and hand-built primitives.

---

## 🏗 Architecture

```mermaid
flowchart LR
  subgraph Client
    V[Visitor]
    A[Admin]
  end

  subgraph Vercel["Vercel · Next.js 15 App Router"]
    RSC[Server Components<br/>public pages]
    ACT[Server Actions<br/>admin mutations]
    API[Route Handlers<br/>/api/contact · /api/analytics<br/>/api/media · /api/resume]
    MW[middleware<br/>security headers + admin gate]
  end

  DB[(Neon PostgreSQL<br/>Prisma · 15 models)]
  BLOB[(Vercel Blob<br/>images + PDFs)]
  MAIL[Resend API]
  INBOX[Owner inbox]

  V -->|HTTPS| MW --> RSC
  A -->|session cookie| MW --> ACT
  RSC --> DB
  ACT --> DB
  API --> DB
  RSC --> BLOB
  API --> BLOB
  API -->|new contact message| MAIL --> INBOX
  V -->|first-party events| API
```

Request flow worth knowing:

1. **Public pages are server-rendered from the database** — no client fetch waterfall, no loading spinners for content.
2. **Admin writes go through Server Actions** with `assertSameOrigin()` + `requireAdmin()` on every one.
3. **The media route proxies storage** so `/api/media/...` is same-origin (strict CSP, no third-party image domain).
4. **Contact messages are stored first, emailed second** — a dead mail provider never loses a lead.

---

## 🚀 Getting started

```bash
# 1. install
npm install

# 2. environment
cp .env.example .env          # defaults are fine for local SQLite

# 3. database + admin account + seed content
npm run setup                 # prisma generate + db push + seed

# 4. run
npm run dev                   # http://localhost:3000
```

`npm run setup` prints the generated admin password **once** and writes it to `ADMIN-CREDENTIALS.txt`
(mode `600`, git-ignored). Sign in at `/admin/login` and change it immediately at **Settings → Change password**.

Want to pick the password yourself?

```bash
ADMIN_EMAIL="you@example.com" ADMIN_PASSWORD="a-strong-password" npm run setup
```

The seed is **idempotent** — re-running never overwrites an existing admin or duplicates content.

> **Designed to degrade honestly.** With no resume uploaded, the download button becomes a "not uploaded yet" state
> instead of a broken link. With no GitHub URL, no GitHub icon renders. With no dates entered, the timeline says
> "dates pending" rather than inventing them.

---

## 🛠 Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on `:3000` |
| `npm run build` | `prisma generate` + production build |
| `npm start` | Production server on `:3000` |
| `npm run setup` | Generate client, push schema, seed |
| `npm run db:push` | Push schema (dev only, no migration history) |
| `npm run db:seed` | Seed admin + content (idempotent) |
| `npm run db:postgres` | Switch Prisma provider to PostgreSQL |
| `npm run db:sqlite` | Switch back to SQLite |
| `npm test` | **21** unit tests — validation, security helpers, rate limiting, formatting |
| `node scripts/smoke.mjs` | **112** HTTP integration + security checks against a running server |
| `node scripts/verify-live.mjs` | Playwright run against the deployed site — pages, Blob imagery, resume PDF, admin login, console hygiene |
| `node scripts/qa-visual.mjs` | Screenshots, theme switching, responsive overflow, form validation |
| `node scripts/qa-perf.mjs` | Real-browser Core Web Vitals per page |
| `node scripts/backup.mjs` | Timestamped database + uploads archive |
| `bash scripts/go-live.sh` | Deploy gate: refuses masked env values, pushes schema, seeds |

---

## 📁 Project structure

```
app/
  (site)/            public site (layout, home, projects, project detail, resume)
  admin/
    login/           sign-in (outside the guarded shell — avoids a redirect loop)
    actions/         server actions: auth, content, messages, resume, media
    (dashboard)/     authenticated shell + all CMS screens
  api/               contact, analytics, media, resume view/download
  layout.tsx         fonts, theme bootstrapping, metadata
  sitemap.ts robots.ts opengraph-image.tsx not-found.tsx error.tsx
components/
  site/              header, footer, hero, sections, forms, reveal, beacon
  admin/             shell, forms, password form
  ui/                buttons, badges, charts, placeholders, logo, theme toggle
lib/
  db auth auth-policy settings validation analytics storage storage-path
  mail content seo rate-limit admin utils og-avatar
prisma/
  schema.prisma     15 models
  seed.ts           idempotent seed
docs/               design, database, security, deployment, payments, testing, content review
scripts/            smoke, live verify, visual QA, perf, backup, provider switch
tests/              unit tests
```

---

## ✅ Testing & QA

| Suite | Checks | Result |
| --- | --- | --- |
| Unit (`npm test`) | 21 | **21 / 21 pass** |
| HTTP smoke (`scripts/smoke.mjs`) | 112 | **112 / 112 pass** |
| Live browser (`scripts/verify-live.mjs`) | 14 | **14 / 14 pass** on the production deployment |
| Console hygiene | every page | **0 console errors**, 0 uncaught exceptions |

The live suite is not a `curl` script pretending to be QA — it drives Chromium against production and asserts on what a
visitor actually sees: hero copy, 5/5 dashboard images loading from Blob, the resume PDF returning
`200 application/pdf`, `/admin` redirecting to `/admin/login?next=/admin`, a real login, CMS list contents, and the
console log.

**Four production-only bugs this found** (all fixed, all recorded in [`docs/TESTING.md`](docs/TESTING.md)):

| # | Bug | Severity |
| --- | --- | --- |
| 16 | Vercel protected the *production* deployment, returning 403 to every visitor | critical |
| 17 | `vercel env pull` masked a secret as `[sensitive]`, seeding an admin with an unloggable email | critical |
| 18 | Blob-hosted PDFs cannot render in an iframe under `frame-src 'self'` → same-origin `/api/resume/view` route | high |
| 19 | A file named `.env.production` is auto-loaded by Next and hijacked the local server | medium |

The report also lists what is **not** covered — no load testing, no cross-browser matrix beyond Chromium, no
penetration test. It is a report, not a certificate.

---

## 🔐 Security

Implemented, not aspirational:

- **Passwords** — `scrypt` with per-user salt, constant-time comparison
- **Sessions** — opaque tokens in HTTP-only, `SameSite=Lax`, `Secure` cookies; stored hashed in the database with
  expiry and revocation; active sessions listed in Settings
- **RBAC + audit** — role checks on every action, `AuditLog` rows for logins, content changes and deletions
- **CSRF** — `assertSameOrigin()` on every mutating Server Action and route handler
- **Rate limiting** — per-IP sliding windows on login, contact and analytics endpoints, with escalating blocks
- **Input** — Zod schemas on every entry point; server-side sanitisation of rich text; parameterised queries via Prisma
- **Uploads** — size caps, extension allow-list **and** magic-byte sniffing; filenames regenerated server-side
- **Headers** — explicit CSP (`default-src`, `script-src`, `frame-src`, `connect-src`, `object-src 'none'`),
  `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS in production. `script-src` still allows
  `'unsafe-inline'` for Next's inline bootstrap — a documented limitation, not a silent one
- **Secrets** — never hard-coded; `.env*`, credentials and databases are git-ignored; the deploy script aborts on
  masked env values

What is **not** covered: 2FA, SSO, WAF-grade DDoS protection, and a third-party penetration test. See
[`docs/SECURITY.md`](docs/SECURITY.md) for the threat model and the gaps.

---

## ☁️ Deployment

Live on **Vercel + Neon Postgres + Vercel Blob + Resend**, following
[`docs/DEPLOY-VERCEL.md`](docs/DEPLOY-VERCEL.md).

```bash
npm run db:postgres      # 1. switch Prisma provider
npx prisma generate      # 2. regenerate client
vercel deploy --prod     # 3. ship

npm run db:sqlite        # 4. restore local dev to SQLite
```

`bash scripts/go-live.sh` wraps the whole gate: it refuses to deploy with masked (`[sensitive]`) env values, pushes the
schema, seeds the admin, and uploads assets to Blob.

**Production setup notes**

| Concern | Decision |
| --- | --- |
| Production access | Public. Preview deployments stay behind Vercel Authentication. |
| Database region | `us-east-1` (Neon free tier). `ap-south-1` would cut latency for Indian visitors. |
| Mail | Resend HTTP API — SMTP egress is blocked on Vercel |
| Secrets | `--type config` for pullable values; a `[sensitive]` placeholder once broke a login, so the gate now fails on it |
| Backups | `node scripts/backup.mjs` → timestamped archive of DB + uploads |

---

## 🎨 Design system

Tokens, not one-off classes:

| Token | Light | Dark |
| --- | --- | --- |
| `--bg` | `251 251 249` | `8 10 14` |
| `--grid` (hero backdrop) | `216 214 206` | `58 70 88` |
| `--grid-alpha` | `0.9` | `0.85` |
| `--accent` | 5 palettes, admin-selected | mirrors the same palette, brighter |

The hero grid is deliberately tuned per theme — dark surfaces need a *lighter* line and more alpha to read at the same
weight, so `--grid` and `--grid-alpha` are separate tokens instead of one shared value. Type is a pairing of a tight
display sans for statements and a monospace for labels, so "data console" reads through the typography rather than
through decoration. Full rationale: [`docs/DESIGN.md`](docs/DESIGN.md).

---

## 🧭 Honesty rules baked into the code

1. **No invented metrics** — findings render only when filled in; otherwise the page says they are not published yet.
2. **No fake proficiency bars** — bars appear only where an admin set a value.
3. **No dead buttons** — external links render only when a URL exists.
4. **No fabricated logins** — failed attempts are rate-limited; unauthenticated admin requests are rejected in
   middleware *and* re-verified against the database.
5. **No pretend integrations** — with no mail provider configured, messages are stored and flagged
   "email notification not sent". Nothing claims to have been delivered.

---

## 📊 Content status

**Live from verified sources**

- Experience: Talent Portus — **Pre-Sales Associate** (Nov 2026 – present, current) and **Data Analyst Intern**
  (Jun 2026 – Nov 2026, converted on a PPO)
- Education: BCA (in progress), Class 12 74.8% (2024), Class 10 81.5% (2022)
- Certifications: Basics of Data Analytics (Microsoft × PW), Basic Computer Skills
- 38 skills across 7 categories, 2 experience entries, 3 education records
- Three projects, each with its own case study, gallery and source links:
  **Superstore Sales Analysis — Excel Dashboard** (featured), **Amazon Sales Dashboard — Power BI**, **Netflix Clone**
- Resume PDF, served from Blob through a same-origin viewer route

**Still to be filled in** (all editable in `/admin`)

- Certification dates and the issuer for "Basic Computer Skills"
- School names for Class 12 / Class 10
- Netflix Clone repository or live link, if public
- A native-resolution export of the Amazon Power BI dashboard

---

## 📈 Live status

[`STATUS.md`](STATUS.md) is rewritten every day at 16:00 IST by
[`.github/workflows/daily-status.yml`](.github/workflows/daily-status.yml): it probes the deployed routes, asserts what
a visitor would notice (hero copy, project listings, a real `%PDF` from the resume route) and appends a row to
[`docs/status/history.csv`](docs/status/history.csv). No manual edits — if the site is down, the file says so.

## 📚 Documentation

| Document | Contents |
| --- | --- |
| [`docs/DESIGN.md`](docs/DESIGN.md) | Reference analysis, design direction, tokens, accessibility decisions |
| [`docs/DATABASE.md`](docs/DATABASE.md) | Schema, relationships, indexes, migrations, backups & recovery |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Environment variables, PostgreSQL switch, storage, SMTP, caching |
| [`docs/DEPLOY-VERCEL.md`](docs/DEPLOY-VERCEL.md) | The exact Vercel + Neon + Blob + Resend runbook, including what bit us |
| [`docs/SECURITY.md`](docs/SECURITY.md) | Threat model, implemented controls, what is *not* covered |
| [`docs/TESTING.md`](docs/TESTING.md) | Test report: what was tested, results, 19 bugs found and fixed, what remains |
| [`docs/PAYMENTS.md`](docs/PAYMENTS.md) | Why no payment gateway ships, and the exact upgrade path |
| [`docs/CONTENT-REVIEW.md`](docs/CONTENT-REVIEW.md) | Every piece of copy that needed confirmation before launch |

---

## 🚫 Not built on purpose

- **Payments** — evaluated and documented, not implemented. No card data, no half-finished checkout, no
  `stripe.charges.create()` in a comment. [`docs/PAYMENTS.md`](docs/PAYMENTS.md) has the upgrade path.
- **A WYSIWYG editor** — markdown-ish text areas instead, because a rich-text editor invites HTML injection that a
  portfolio does not need to defend against.
- **Third-party analytics** — the beacon is first-party, aggregates on the server, and the privacy notice says so.

---

## 👤 Author

**Abhichal Gautam** — Data Analytics · Business Intelligence · Dashboard Development · Pre-Sales

[Live site](https://abhichal-portfolio.vercel.app) ·
[GitHub](https://github.com/abhichal-gautam81) ·
[LinkedIn](https://www.linkedin.com/in/abhichal-gautam/) ·
[abhichal501@gmail.com](mailto:abhichal501@gmail.com)

<sub>Built with Next.js, Prisma and Tailwind. Admin credentials are not published in this repository — the panel is
private by design.</sub>
