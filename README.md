# Abhichal Gautam — Portfolio & Content Platform

A production-shaped personal portfolio for **Abhichal Gautam** (data analytics · business intelligence · dashboard
development), built as a real full-stack application: a public marketing site backed by a database, plus a
session-authenticated admin panel that controls every word, project, file and visitor metric on the site.

Nothing on the public site is hard-coded: headings, skills, timeline entries, projects, certifications, the resume
PDF, navigation, theme and SEO copy all come from PostgreSQL/SQLite through Prisma.


**Live:** <https://abhichal-portfolio.vercel.app> · Runs on Vercel (Next.js) + Neon Postgres + Vercel Blob.

![Home (dark)](docs/screenshots/home-dark.jpg)

| Projects archive | Case study |
| --- | --- |
| ![Projects](docs/screenshots/projects.jpg) | ![Case study](docs/screenshots/case-study.jpg) |

| Admin overview | Resume |
| --- | --- |
| ![Admin](docs/screenshots/admin-overview.jpg) | ![Resume](docs/screenshots/resume.jpg) |

---

## 1. What is in the box

**Public site**

| Route | Purpose |
| --- | --- |
| `/` | Hero, capability strip, About, Skills, Experience, Projects, Education & Certifications, Resume block, Contact |
| `/projects` | Full project archive |
| `/projects/[slug]` | Case study: problem, objectives, methodology, findings, results, screenshots, links |
| `/resume` | Inline PDF viewer + download (auto-switches to the newest published version) |
| `/404`, `/500` | Custom error states |
| `/sitemap.xml`, `/robots.txt`, `/opengraph-image` | SEO surface (dynamic) |

**Admin panel** (`/admin`, no public access)

- Overview: page views, unique visitors, project views, resume downloads, messages, traffic trend, referrers, most-viewed projects, content checklist, activity feed, audit log
- Analytics: 7/30/90-day ranges, daily series, top pages, referral sources, devices, project engagement, recent events
- Projects: create/edit/delete, publish or draft, featured flag, cover + gallery uploads, per-project view counts
- Skills: categories and skills, add/edit/delete/reorder, optional proficiency (never auto-generated)
- Experience / Education / Certifications: full CRUD with visibility toggles and ordering
- Messages: search, status and date filters, mark read, archive, delete, CSV export
- Resume: upload PDF versions, publish one as live, keep old versions private, per-version download counts
- Profile & About: every hero and about paragraph, interests, social links, portrait upload
- Settings: accent colour, default theme, visitor theme switching, section on/off switches, navigation, social links, SEO, privacy notice, maintenance mode, analytics toggle, password change, active sessions

**Backend**

- Next.js 15 App Router, React 19, TypeScript (strict), Tailwind CSS
- Prisma ORM — **SQLite by default, PostgreSQL with one flag** (`node scripts/use-postgres.mjs`)
- 14 tables with primary/foreign keys, indexes and cascade rules (see `docs/DATABASE.md`)
- Server Actions for all admin mutations (with origin + session checks), Route Handlers for public APIs
- First-party analytics (no third-party trackers), file uploads validated by magic bytes, CSV export guarded against formula injection

---

## 2. Quick start

```bash
# 1. install
npm install

# 2. environment
cp .env.example .env          # then edit if needed

# 3. database + admin account + seed content
npm run setup                 # prisma generate + db push + seed

# 4. run
npm run dev                   # http://localhost:3000
```

`npm run setup` prints the generated admin password **once** and writes it to `ADMIN-CREDENTIALS.txt`
(file mode 600, git-ignored). Sign in at `/admin/login` and change it immediately at **Settings → Change password**.

### Prefer to choose the password?

Set it before seeding:

```bash
ADMIN_EMAIL="you@example.com" ADMIN_PASSWORD="a-strong-password" npm run setup
```

The seed is idempotent — re-running it never overwrites an existing admin or duplicates content.

> **Currently unsigned-in?** The site is designed to degrade honestly. With no resume uploaded, the download
> button becomes a "not uploaded yet" state instead of a broken link; with no GitHub URL, no GitHub icon appears;
> with no dates entered, the timeline says "dates pending" rather than inventing them.

---

## 3. Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on :3000 |
| `npm run build` | `prisma generate` + production build |
| `npm start` | Production server on :3000 |
| `npm run setup` | Generate client, push schema, seed |
| `npm run db:push` | Push schema (no migration history — dev only) |
| `npm run db:seed` | Seed admin + content (idempotent) |
| `npm test` | 21 unit tests (validation, security helpers, rate limiting, formatting) |
| `node scripts/smoke.mjs` | 77 HTTP integration/security checks against a running server |
| `node scripts/qa-visual.mjs` | Playwright: screenshots, console errors, theme switching, responsive overflow, admin login, form validation |
| `node scripts/qa-perf.mjs` | Real-browser Core Web Vitals per page |
| `node scripts/backup.mjs` | Timestamped database + uploads archive |
| `node scripts/use-postgres.mjs` | Switch Prisma provider to PostgreSQL |

---

## 4. Project structure

```
app/
  (site)/            public site (layout, home, projects, project detail, resume)
  admin/
    login/           sign-in (outside the guarded shell — avoids a redirect loop)
    actions/         server actions: auth, content, messages, resume, media
    (dashboard)/     authenticated shell + all CMS screens
  api/               analytics, contact, resume download, media serving
  layout.tsx         fonts, theme bootstrapping, metadata
  sitemap.ts robots.ts opengraph-image.tsx not-found.tsx error.tsx
components/
  site/              header, footer, hero, sections, forms, reveal, beacon
  admin/             shell, forms, password form
  ui/                buttons/badges/charts/placeholders primitives
lib/
  db.ts auth.ts settings.ts validation.ts analytics.ts storage.ts mail.ts
  content.ts seo.ts rate-limit.ts utils.ts admin.ts
prisma/
  schema.prisma seed.ts
docs/                design, database, security, deployment, payments, testing, content review
scripts/             smoke, visual QA, perf, backup, provider switch
tests/               unit tests
```

---

## 5. Documentation

| Document | Contents |
| --- | --- |
| [`docs/DESIGN.md`](docs/DESIGN.md) | Reference analysis, design direction, design system, accessibility decisions |
| [`docs/DATABASE.md`](docs/DATABASE.md) | Schema, relationships, indexes, migrations, backups & recovery |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Environment variables, PostgreSQL switch, hosting, storage, SMTP, cache behaviour |
| [`docs/SECURITY.md`](docs/SECURITY.md) | Threat model, implemented controls, what is *not* covered |
| [`docs/PAYMENTS.md`](docs/PAYMENTS.md) | Why no payment gateway ships, and the exact upgrade path |
| [`docs/TESTING.md`](docs/TESTING.md) | Test report: what was tested, results, bugs found and fixed, what remains |
| [`docs/CONTENT-REVIEW.md`](docs/CONTENT-REVIEW.md) | Every piece of copy that needs your confirmation before launch |

---

## 6. Honesty rules baked into the code

These are deliberate product decisions, not omissions:

1. **No invented metrics.** Project results and key findings render only when filled in; otherwise the page states
   they are not published yet.
2. **No fake proficiency bars.** Skill bars appear only for skills where you set a value.
3. **No dead buttons.** External links render only when a URL exists.
4. **No fabricated credentials.** Failed logins are rate-limited; unauthenticated admin requests are rejected at the
   edge *and* re-verified against the database.
5. **No pretend integrations.** If SMTP is unset, notifications are stored in the admin inbox and flagged
   "email notification not sent" — nothing claims to have been delivered.

---

## 7. Content status (updated after the resume + project brief arrived)

**Now live from verified sources**

- Resume PDF (v1 = your upload, v2 = regenerated with the corrected role and dates; v2 is active)
- Experience: Talent Portus — **Pre-Sales Associate** (Nov 2026 – Present, current) and **Data Analyst Intern**
  (Jun 2026 – Nov 2026, converted on a PPO), with the resume's responsibilities
- Education: BCA (in progress), Class 12 74.8% (2024), Class 10 81.5% (2022)
- Skills topped up from the resume: Data Collection, Dynamic Arrays, Data Modeling, Charts, Slicers,
  Responsive Design, Communication, Teamwork, Record Keeping, Meeting Deadlines
- **Superstore Sales Analysis — Excel Dashboard** (primary featured project) with the five reported findings
  used exactly as supplied, plus the LinkedIn source write-up link
- **Amazon Sales Dashboard — Power BI** (second featured project) with the enhanced dashboard screenshot,
  the original capture in its gallery, and KPIs read from that screenshot
- Netflix Clone updated with the resume's project bullets
- Certifications: Basics of Data Analytics (Microsoft × PW) and Basic Computer Skills
- GitHub: `github.com/abhichal-gautam81`, linked in the header, footer and contact section

**Still needs you** (all editable in the admin panel):

- Certification dates and the issuer for "Basic Computer Skills" → `/admin/certifications`
- School names for Class 12 / Class 10 (currently "School details to be added") → `/admin/education`
- A Superstore dashboard screenshot (its cover is a labelled placeholder) → `/admin/projects`
- A native-resolution export of the Amazon dashboard (the supplied capture is 789×433; the enhanced version is
  1957×1077 but upscaling cannot add detail) → `/admin/projects`
- Netflix Clone repository / live link, if public → `/admin/projects`

See [`docs/CONTENT-REVIEW.md`](docs/CONTENT-REVIEW.md) for the per-item checklist.
