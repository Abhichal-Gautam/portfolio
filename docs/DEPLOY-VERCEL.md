# Deploy: Vercel + Neon Postgres + Vercel Blob

The stack this app was built for: **Next.js on Vercel**, **Neon Postgres** for data, **Vercel Blob** for uploads.
Free tier covers all three. Budget ~20 minutes.

Already done in the codebase (nothing to write yourself):

| Concern | Status |
| --- | --- |
| Blob storage driver | `lib/storage.ts` switches automatically when `BLOB_READ_WRITE_TOKEN` exists |
| `next/image` for Blob URLs | `remotePatterns` already allows `**.public.blob.vercel-storage.com` |
| Prisma client on build | `postinstall: prisma generate` is in `package.json` |
| Postgres schema switch | `npm run db:postgres` (revert with `npm run db:sqlite`) |
| Moving local files to Blob | `scripts/push-assets-to-blob.mjs` uploads + rewrites DB rows |
| Content for a fresh DB | `prisma/content.ts` → `npm run db:seed` reproduces the live site |

### What has actually been tested

This guide is not theoretical. The production path was exercised end-to-end against a real **PostgreSQL 19** server
before writing it:

| Step | Result |
| --- | --- |
| `npm run db:postgres` + `prisma db push` | schema created cleanly, no manual SQL |
| `npm run db:seed` on Postgres | all content written; experience, education, certifications, projects and 38 skills match the SQLite site |
| `next build` against Postgres | 17/17 static pages generated |
| App served from Postgres | **101/105** smoke checks pass — the same suite minus the résumé checks, which fail only because a fresh database has no PDF yet (step 2 below fixes that) |
| Writes on Postgres | contact message + analytics inserts verified |
| `push-assets-to-blob.mjs --dry` | correct plan for all 5 files, including publishing the *newest* résumé PDF |
| Blob upload itself | **not** testable without your Vercel account — this is the one step you must run yourself |

One thing the test caught: **`next build` needs `DATABASE_URL` at build time**, because project pages are statically
generated from the database. On Vercel the variable is present during the build, so it just works; locally you must pass
it explicitly (see step 2).

---

## 1. Neon: create the database

1. Sign in at **https://neon.tech** → **New Project**.
2. Name: `portfolio`. Region: the one closest to your users (e.g. `AWS ap-south-1 / Mumbai` for India).
3. Postgres version: default (16 or 17).
4. Copy the **connection string** from the dashboard. It looks like:

```
postgresql://neondb_owner:PASSWORD@ep-cool-name-123456.ap-south-1.aws.neon.tech/neondb?sslmode=require
```

Two notes that save pain later:

- Use the **pooled** connection string for the app (`...-pooler...` host) — it survives serverless concurrency.
- Keep `?sslmode=require`. Neon rejects unencrypted connections.

## 2. Push the schema and seed the content

**Fastest route — one script.** Put `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN` in `.env.deploy`, then:

```bash
bash scripts/go-live.sh --check    # validates the env file, changes nothing
bash scripts/go-live.sh            # switch schema → push → seed → build check → upload assets
```

It stops at the first problem with a plain-English message and prints the remaining Vercel steps at the end. The manual
equivalent is below if you prefer to run each step yourself.

**Why `.env.deploy` and not `.env.production`:** Next.js automatically loads `.env`, `.env.local` and
`.env.production`/`.env.development` at boot. A file named `.env.production` holding the Neon URL overrides your local
SQLite setup the moment you run `next start`, which is exactly the trap this project hit — the local server started
querying Neon with a SQLite client and returned 500s. `.env.deploy` is inert to Next and only read by
`go-live.sh` / `--env-file`, so local and production environments never bleed into each other.

```bash
# 1. create .env.deploy with the Neon URL (pooled host, sslmode=require)
echo 'DATABASE_URL="postgresql://neondb_owner:...@ep-...-pooler.ap-south-1.aws.neon.tech/neondb?sslmode=require"' > .env.deploy

# 2. switch the schema and regenerate the client
npm run db:postgres              # prisma/schema.prisma → provider = "postgresql"
npx prisma generate

# 3. create the tables and write the content
node --env-file=.env.deploy ./node_modules/prisma/build/index.js db push
node --env-file=.env.deploy ./node_modules/.bin/tsx prisma/seed.ts

# 4. sanity check: the build must succeed against Neon before you deploy
node --env-file=.env.deploy ./node_modules/.bin/next build
```

`--env-file` keeps the connection string out of your shell history. If your Node is older than 20, export
`DATABASE_URL` manually instead.

The seed creates the admin account and writes all content from `prisma/content.ts`. If you leave
`ADMIN_PASSWORD` unset, it generates a strong password and prints it **once** — copy it, you will change it after
deploying.

> Why not `prisma migrate deploy`? The project ships one baseline schema and uses `db push` by design (see
> `docs/DATABASE.md`). If you later add columns, generate a real migration and switch to `migrate deploy`.

## 3. Vercel Blob: create the store

1. Vercel dashboard → your project → **Storage** → **Create** → **Blob**.
2. Name: `portfolio-assets`. Access: **Public** (the app serves these to anonymous visitors).
3. Copy the **`BLOB_READ_WRITE_TOKEN`** (starts with `vercel_blob_rw_`).

Upload the existing files from `./storage` and rewrite the database in one command (this is already part of
`scripts/go-live.sh` if you used it):

```bash
# .env.deploy must contain BLOB_READ_WRITE_TOKEN and the Neon DATABASE_URL
node --env-file=.env.deploy scripts/push-assets-to-blob.mjs --dry   # preview the plan
node --env-file=.env.deploy scripts/push-assets-to-blob.mjs         # do it
```

It uploads the résumé PDF, the dashboard screenshots and any certificate/portrait images, then points every database
row at the new `https://…public.blob.vercel-storage.com/...` URL.

Two details worth knowing:

- If the target database has **no active résumé row** (which is the case on a freshly seeded Neon database, since the PDF
  is gitignored), the script publishes the **newest** PDF from `storage/resumes/` as version 1. Override with
  `RESUME_FILE=1712345678` if you want a specific one.
- Re-running is safe: rows that already hold an `https://` URL are skipped.

## 4. Import the project into Vercel

1. Push this folder to a GitHub repository (`abhichal-gautam81/portfolio` works).
2. Vercel → **Add New… → Project** → import that repo.
3. Framework preset: **Next.js** (auto-detected). Build command: `npm run build`. Output: default.
4. **Environment Variables** — add these before the first build:

| Variable | Value | Why |
| --- | --- | --- |
| `DATABASE_URL` | Neon **pooled** connection string | Prisma datasource |
| `BLOB_READ_WRITE_TOKEN` | `vercel_blob_rw_…` | switches storage to Blob |
| `NEXT_PUBLIC_SITE_URL` | `https://your-domain.com` | canonical URLs, sitemap, OG |
| `FRAME_ANCESTORS` | `'self'` | stops third-party sites framing yours (see `docs/SECURITY.md`) |
| `ADMIN_EMAIL` | your email | used only by the seed |
| `NOTIFY_EMAIL` | your email | contact-form notifications |
| `SMTP_HOST` … `MAIL_FROM` | optional | leave blank to queue messages in `/admin/messages` |

Do **not** add `ADMIN_PASSWORD` in Vercel — the admin already exists in Neon.

5. **Deploy.** First build takes 2–3 minutes.

> `prisma/schema.prisma` must be `provider = "postgresql"` **in the commit you deploy**. If you ran `db:postgres`
> locally, commit that change.

## 5. Post-deploy checks (5 minutes)

```bash
BASE=https://your-domain.com
curl -sI $BASE | grep -iE "content-security|x-frame|strict-transport"   # headers present
curl -s $BASE/sitemap.xml | head -20                                     # absolute URLs use your domain
curl -s -o /dev/null -w "%{http_code}\n" $BASE/api/resume/download       # 200 + application/pdf
curl -s -o /dev/null -w "%{http_code}\n" $BASE/admin                     # 307 → /admin/login
```

Then in the browser:

1. `/admin/login` — sign in, then **Settings → Change password** immediately.
2. Upload a test image to a project → it should return a `blob.vercel-storage.com` URL. Delete it.
3. Submit the contact form → the message appears in `/admin/messages`.
4. Toggle dark/light, and reload in both — the choice must persist (cookie, not localStorage).
5. Open `/projects/amazon-sales-dashboard` on a phone → dashboard image loads from Blob.

## 6. Domain

Vercel → Project → **Settings → Domains** → add your domain → point the registrar's nameservers or the provided
`A`/`CNAME` records. Then set `NEXT_PUBLIC_SITE_URL` to the final URL and redeploy (sitemap, canonical tags and OG
image URLs are generated from it).

## 6.5 Five things that bit us on the first real deploy

This deployment was carried out end to end. Each of these cost real debugging time — read them before you redeploy.

### 1. Vercel Authentication was silently protecting production

The project came up with `ssoProtection: { deploymentType: "all_except_custom_domains" }`, so
`abhichal-portfolio.vercel.app` returned a login/challenge screen to everyone — including the owner's own smoke tests.
Production must be public:

```bash
curl -X PATCH https://api.vercel.com/v9/projects/<project> \
  -H "Authorization: Bearer $VERCEL_TOKEN" -H "content-type: application/json" \
  -d '{"ssoProtection":{"deploymentType":"preview"}}'
```

That keeps preview deployments protected and makes production public. Or set it in
**Project → Settings → Deployment Protection**.

### 2. `vercel env pull` masks Secret-type variables

Pulled `.env` files contain the literal string `[sensitive]` for variables stored as Secret. The seed read
`ADMIN_EMAIL=[sensitive]` and created an admin account with an unusable 11-character email address — the password was
correct, the login failed anyway. Store values you need to *read back* as **Config** type (`vercel env add NAME
production --type config`), and never seed from a pulled file without checking it. `scripts/go-live.sh --check` now
refuses to run if it finds `[sensitive]`.

### 3. A file named `.env.production` hijacks local development

Next.js loads `.env.production` automatically. A file with the Neon URL under that name made the *local* server query
production Postgres with the SQLite client — every page 500'd. The deployment env file is therefore **`.env.deploy`**,
which Next ignores and only our scripts read with `--env-file`.

### 4. Blob URLs cannot be framed under `frame-src 'self'`

The résumé preview is an `<iframe>`. With uploads on Blob, the PDF lived on
`*.public.blob.vercel-storage.com` and CSP blocked it, leaving a blank panel. Rather than loosen the policy, the PDF is
streamed through `/api/resume/view` (same origin, `Content-Disposition: inline`).

### 5. Vercel's bot checkpoint will block your test scripts

A few hundred requests from one IP in a minute triggers "Vercel Security Checkpoint" — 403s for curl and for headless
Chromium alike. Your human visitors never see it. Verify with a real browser instead:
`BASE=https://your-site ADMIN_PASSWORD=… node scripts/verify-live.mjs` (14 checks, screenshots into `qa-live/`).

## 6.6 Contact-form email delivery (Resend)

The contact form always writes the message to the database. To also receive it by email, on a host that blocks SMTP,
use Resend — its HTTP API needs no ports.

1. **resend.com** → sign up (free: 3,000 emails/month, 100/day) → **API Keys → Create** (Sending access).
2. Add the key to Vercel as an environment variable (Production):

   ```bash
   printf '%s' 're_xxxxxxxx' | vercel env add RESEND_API_KEY production --token=$VERCEL_TOKEN
   ```

   Then **Deployments → ⋯ → Redeploy** (env changes need a new deployment).
3. `MAIL_FROM` decides the sender. Without a verified domain, Resend only delivers **to your own account address**, so:

   ```
   MAIL_FROM="Portfolio <onboarding@resend.dev>"
   ```

   Once you verify a domain (e.g. `abhichalgautam.com`) you can switch to `Portfolio <hello@abhichalgautam.com>` and
   mail to any inbox.
4. `NOTIFY_EMAIL` is where the notification lands.

What the email contains: the visitor's name, address and message, the subject as the heading, and a **Reply-To set to
the visitor's address** — replying in Gmail goes straight back to them, no copy-paste. Every field is HTML-escaped
first, so a visitor cannot inject markup into your inbox.

How to tell it worked: `/admin/messages` shows **"email notification not sent"** next to any message whose notification
failed or was never configured. Nothing is reported as sent unless the provider returned 2xx.

## 7. Things that behave differently on serverless

| Concern | Local | Vercel | What to do |
| --- | --- | --- | --- |
| Uploads | `./storage` on disk | Blob | handled — automatic once the token exists |
| Rate limiting | in-process memory | per lambda instance, so limits are approximate | fine for a portfolio; use Upstash Redis if you ever need exactness |
| Analytics | DB rows per pageview | same, but each request is a cold-ish lambda | already batched by a beacon; no action |
| Contact email | SMTP from your machine | SMTP ports are blocked on Vercel's free tier | leave SMTP blank → messages queue in `/admin/messages` |
| Prisma cold start | warm | ~200–400 ms first query per instance | use the pooled Neon URL; see below |

### Three traps worth knowing

1. **`ssl` on Neon.** If queries fail with `P1001`, you almost certainly used the direct (non-pooled) host inside a
   serverless function, or dropped `?sslmode=require`.
2. **Prisma on Vercel** needs `prisma generate` **before** `next build`; that is why `postinstall` exists. If your
   deploy logs "Prisma Client did not initialize", delete the build cache and redeploy.
3. **`.env` is never uploaded.** Everything must be in Vercel's environment variables — including
   `NEXT_PUBLIC_SITE_URL`, or canonical/OG URLs will point at `localhost`.

## 8. After the first deploy

- Delete the local `ADMIN-CREDENTIALS.txt` once you have changed the password (it is gitignored, but still).
- Keep the Neon free tier's storage in mind: the analytics table grows with traffic. If you want to cap it, prune
  events older than 90 days:

```sql
DELETE FROM "AnalyticsEvent" WHERE "createdAt" < now() - interval '90 days';
DELETE FROM "PageSession"   WHERE "startedAt" < now() - interval '90 days';
```

- Backups: Neon keeps point-in-time restore for free-tier retention windows; also run `npm run` backup locally against
  Neon when you change content you care about (see `docs/DATABASE.md`).

## Rollback

Vercel keeps every deployment — **Deployments → ⋯ → Promote to Production** on an earlier build. Database schema
changes are the exception: if you pushed a destructive change, restore from a Neon branch or from the SQL dump in
`backups/`.
