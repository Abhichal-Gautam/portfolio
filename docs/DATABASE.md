# Database

## Provider strategy

`prisma/schema.prisma` ships with **SQLite** so a fresh clone runs with zero infrastructure. The schema is written to
be portable: no provider-specific column types, no native enums (validated `String` fields instead), no arrays.

```bash
node scripts/use-postgres.mjs     # provider = "postgresql"
npx prisma generate
npx prisma migrate deploy
```

For production use PostgreSQL — it is the recommended target in `docs/DEPLOYMENT.md`.

## Where seed content lives

`npm run db:seed` reads authored copy from **`prisma/content.ts`** — profile, skills, experience, education,
certifications and the three case studies, with the source of every fact recorded in comments. `prisma/seed.ts` only
creates the admin account and writes that content idempotently (natural-key look-ups, no duplication), so a fresh
database reproduces the live site exactly. That was verified by seeding a throwaway database and diffing it against the
live one across profile, experience, education, certifications, projects, project images and all 38 skill entries.

## Tables (14)

| # | Table | Purpose | Key columns | Indexes |
| --- | --- | --- | --- | --- |
| 1 | `AdminUser` | Admin accounts | `email` unique, `passwordHash` (bcrypt, cost 12), `role`, `isActive`, `mustChangePw`, `lastLoginAt` | `email` |
| 2 | `Session` | Server-side sessions | `id` = SHA-256 of the cookie token, `adminId` FK → AdminUser (cascade), `expiresAt`, `userAgent`, `ip` | `adminId`, `expiresAt` |
| 3 | `AuditLog` | Every admin mutation | `adminId` FK (set null on delete), `action`, `entity`, `entityId`, `ip` | `createdAt`, `entity` |
| 4 | `Profile` | Singleton (`id = "main"`) hero/about/contact content | name, headline, subheadline, about paragraphs, philosophy, interests, socials, photo | — |
| 5 | `SkillCategory` | Skill grouping | `slug` unique, `sortOrder` | `sortOrder` |
| 6 | `Skill` | Individual skill | `categoryId` FK (cascade), `proficiency` nullable, `levelLabel`, `isVisible`, `sortOrder` | `categoryId+sortOrder` |
| 7 | `Experience` | Timeline entries | dates as `YYYY-MM` strings, `isCurrent`, `highlights` (JSON text), `sortOrder` | `sortOrder` |
| 8 | `Education` | Degrees | `startYear`/`endYear`, `isCurrent` | `sortOrder` |
| 9 | `Certification` | Certificates | `issueDate`, `credentialUrl`, `imageUrl` | `sortOrder` |
| 10 | `Project` | Case studies | `slug` unique, `status` DRAFT/PUBLISHED, `viewCount`, JSON `objectives`/`keyFindings` | `status+sortOrder`, `slug` |
| 11 | `ProjectImage` | Gallery | `projectId` FK (cascade), `url`, `alt`, `caption`, `sortOrder` | `projectId+sortOrder` |
| 12 | `ContactMessage` | Inbox | `status` NEW/READ/ARCHIVED, `spamFlag`, `notified`, `ip` | `status+createdAt`, `createdAt` |
| 13 | `ResumeFile` | PDF versions | `storedPath`, `version`, `isActive` (one live), `downloads`, `checksum` | `isActive`, `uploadedAt` |
| 14 | `SiteSetting` | Key/value JSON settings (`site_settings`) | `key` unique | `key` |
| 15 | `AnalyticsEvent` | First-party events | `type`, `path`, `projectId` FK (set null), `sessionId`, `referrer`, `device` | `type+createdAt`, `createdAt`, `sessionId`, `projectId` |

`AnalyticsEvent` is the 15th table because page views and project views are separated from messages; the brief listed
12 tables and this design adds sessions, audit logs and per-project images as first-class tables rather than blobs.

## Why these choices

- **Sessions in the database, not JWTs.** Revocation is immediate (password change deletes all other sessions) and a
  stolen cookie can be killed server-side. Only the hash of the token is stored, so a database leak does not hand over
  live sessions.
- **`enum`-like strings + Zod.** Prisma enums don't exist on SQLite; validating at the boundary keeps one schema
  portable across providers.
- **JSON in `String` columns** for objectives/findings/highlights: the admin edits them as textareas (one item per
  line). This avoids SQLite's lack of array types while staying queryable enough for this workload.
- **`viewCount` denormalised on `Project`** so the public site never counts rows on render; the append-only
  `AnalyticsEvent` table remains the source of truth for trends.
- **One active `ResumeFile`** enforced in application code (`updateMany({ isActive: false })` then set one) because
  SQLite has no partial unique index.

## Migrations

Development:

```bash
npx prisma migrate dev --name init      # creates prisma/migrations/*
```

Production:

```bash
npx prisma migrate deploy               # applies committed migrations, no schema drift
npx prisma migrate status               # verify
```

`npm run db:push` exists for throwaway environments only — never use it against production data.

## Backups & recovery

**SQLite (default)**

```bash
node scripts/backup.mjs            # → backups/portfolio-<timestamp>.tar.gz (db + uploads)
node scripts/backup.mjs --db-only
```

Restore:

```bash
# stop the app first
tar -xzf backups/portfolio-<timestamp>.tar.gz -C .
npx prisma migrate status
```

A nightly cron is enough for a portfolio:

```cron
15 3 * * * cd /srv/portfolio && node scripts/backup.mjs >> logs/backup.log 2>&1
```

**PostgreSQL**

```bash
pg_dump "$DATABASE_URL" --format=custom --file=backup-$(date +%F).dump
pg_restore --clean --if-exists --dbname="$DATABASE_URL" backup-2026-12-29.dump
```

Also copy `./storage` (uploaded PDFs and images) — it is not in the database. Managed Postgres (Neon, Supabase, RDS)
should have point-in-time recovery enabled; keep a weekly off-provider dump anyway.

## Data integrity rules enforced in code

- Deleting a `Project` cascades to its images and nulls the analytics `projectId` (historic counts survive).
- Deleting a `SkillCategory` with skills is **refused** rather than silently deleting them.
- The active résumé cannot be deleted until another version is published.
- All mutations validate with Zod before touching the database, and every admin mutation writes an `AuditLog` row.
