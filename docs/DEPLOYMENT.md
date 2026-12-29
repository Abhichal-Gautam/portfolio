# Deployment

> **Recommended path:** [`docs/DEPLOY-VERCEL.md`](DEPLOY-VERCEL.md) walks through Vercel + Neon Postgres + Vercel Blob
> step by step, including the one-time asset migration. This file covers the general variables and self-hosting.

## 0. One build-time setting to know about

`FRAME_ANCESTORS` (default `'self' https://*.e2b.app https://*.arena.ai`) controls who may iframe the site. The default
exists so hosted preview panels can embed the app inside a sandbox iframe. For a real domain set
`FRAME_ANCESTORS="'self'"` before building — that restores `X-Frame-Options: SAMEORIGIN` and blocks all third-party
framing. Details in `docs/SECURITY.md`.

## 1. Environment variables

Copy `.env.example` → `.env` and set real values. Nothing sensitive is ever hard-coded.

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Yes | `file:./data/portfolio.db` for SQLite; `postgresql://…?sslmode=require` for Postgres |
| `NEXT_PUBLIC_SITE_URL` | Yes in production | Drives canonical URLs, sitemap, OG image URLs. No trailing slash |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | Seed only | Used once by `npm run db:seed`. If `ADMIN_PASSWORD` is empty a strong password is generated and printed once |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` / `SMTP_USER` / `SMTP_PASSWORD` | Optional | Without these, contact notifications are stored in the admin inbox and flagged as unsent |
| `MAIL_FROM` / `NOTIFY_EMAIL` | Optional | From address and where notifications go |
| `STORAGE_DIR` | No | Defaults to `./storage` |

Never commit `.env`. On managed hosts, set variables in the dashboard.

## 2. PostgreSQL (recommended for production)

```bash
node scripts/use-postgres.mjs        # provider = "postgresql"
DATABASE_URL="postgresql://user:pass@host:5432/portfolio?schema=public&sslmode=require"
npx prisma migrate deploy            # or, first time: npx prisma migrate dev --name init
npm run db:seed                      # creates the admin if none exists; never overwrites
npm run build && npm start
```

Managed Postgres options: Neon (serverless-friendly), Supabase, Railway, RDS. Enable point-in-time recovery.

## 3. Hosting options

### A. VPS / Node host (simplest, full functionality)

Works with local-disk uploads, which is what `lib/storage.ts` implements.

```bash
git clone <repo> && cd portfolio
npm ci
cp .env.example .env && nano .env
npm run setup            # generate client, push schema, seed admin
npm run build
NODE_ENV=production npm start       # binds :3000
```

Put Nginx/Caddy in front for TLS and `X-Forwarded-For` (the rate limiter and analytics read it):

```nginx
server {
  server_name abhichal.example.com;
  client_max_body_size 10M;
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

Keep it alive with `systemd` or PM2:

```ini
[Unit]
Description=Portfolio
After=network.target
[Service]
WorkingDirectory=/srv/portfolio
EnvironmentFile=/srv/portfolio/.env
ExecStart=/usr/bin/npm start
Restart=always
User=www-data
[Install]
WantedBy=multi-user.target
```

### B. Vercel (fits the stack, needs two changes)

The code runs on Vercel unchanged **except**:

1. **File storage** — the filesystem is ephemeral. Swap the two functions in `lib/storage.ts`
   (`saveFile`, `deleteStoredFile`) for an object store (Supabase Storage, S3, Cloudflare R2) and keep the
   `/api/media/...` route as the serving layer, or store public URLs directly.
2. **Rate limiting** — serverless instances don't share memory. Replace `lib/rate-limit.ts`'s Map with a shared
   store (Upstash Redis, or a Postgres table). The interface is two functions, so the swap is contained.

Then: connect the repo, add the env vars, run `npx prisma migrate deploy` against your Postgres in the build step
(`"build": "prisma generate && prisma migrate deploy && next build"`).

Do not deploy to Vercel with `STORAGE_DIR` on local disk and assume uploads persist — they will vanish on redeploy.

## 4. File storage

- Local disk: `./storage/{resumes,projects,certs,profile}` — served only through `/api/media/[...path]`
- Uploads never land in `public/`, so nothing is guessed by probing predictable URLs
- `storage/**` is git-ignored; **include it in backups** (see `docs/DATABASE.md`)
- For object storage, preserve the `bucket/filename` key format — the media route and `storedPath` values depend on it

## 5. Email notifications

Set the SMTP block in `.env` (any provider: Gmail app password, Resend SMTP, Postmark, SES, Zoho). Test by submitting
the contact form and checking the admin inbox badge and the `notified` flag in `/admin/messages`.

If SMTP is unset the app degrades honestly: the message is still stored and the admin UI shows
"email notification not sent".

## 6. Caching behaviour (important after deploying)

- Public pages use `revalidate = 60`; admin mutations call `revalidatePath()` so edits appear immediately
- Next keeps a local ISR cache in `.next/cache` and `.next/server/route-cache`
- **If you ever see stale HTML after a deploy**, clear `rm -rf .next/cache .next/server/route-cache` and restart, or
  run with a fresh `.next` (this bit us during testing — see `docs/TESTING.md`, bug #4)

## 7. Post-deploy verification

```bash
BASE=https://your-domain.com node scripts/smoke.mjs     # 77 checks: routes, auth, headers, APIs, traversal
node scripts/qa-perf.mjs                                # Core Web Vitals, if run locally against the URL
```

Manual, in a browser:

1. `/` renders all sections, theme toggle persists across reload, accent picker works
2. `/admin` redirects to `/admin/login`; wrong password shows an error; correct password lands on the dashboard
3. Publish a test project → it appears on `/projects` and in `sitemap.xml`
4. Upload a résumé → the hero button becomes a working download
5. Submit the contact form → message appears in `/admin/messages`
6. `robots.txt` disallows `/admin`; `/admin` responses carry `X-Robots-Tag: noindex`

## 8. Backup & recovery schedule

| What | How | Frequency |
| --- | --- | --- |
| Postgres | `pg_dump --format=custom` (or provider PITR) | Nightly + before every migration |
| SQLite | `node scripts/backup.mjs` | Nightly if self-hosting SQLite |
| `./storage` | Included in `backup.mjs`; otherwise `rclone`/`aws s3 sync` | Nightly |
| `.env` | Password manager (not the repo) | On change |
| Restore drill | Restore into a scratch DB, run `npm start`, load `/` and `/admin` | Quarterly |
