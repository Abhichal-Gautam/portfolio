#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# One-command go-live prep for Vercel + Neon Postgres + Vercel Blob.
#
#   bash scripts/go-live.sh --check    # validate .env.deploy, touch nothing
#   bash scripts/go-live.sh            # switch schema, push, seed, upload assets
#
# It stops at the first failure with a plain-English reason. It never prints or
# commits secrets. After it finishes, only `vercel --prod` (or a git push) is left.
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

ENVFILE="${ENVFILE:-.env.deploy}"
CHECK_ONLY=0
[[ "${1:-}" == "--check" ]] && CHECK_ONLY=1

bold() { printf '\033[1m%s\033[0m\n' "$1"; }
ok()   { printf '  \033[32m✓\033[0m %s\n' "$1"; }
warn() { printf '  \033[33m!\033[0m %s\n' "$1"; }
die()  { printf '\n  \033[31m✖ %s\033[0m\n\n' "$1"; exit 1; }

bold "1/6  Checking $ENVFILE"
[[ -f "$ENVFILE" ]] || die "$ENVFILE not found.
  Create it with:
    echo 'DATABASE_URL=\"postgresql://...@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require\"' > $ENVFILE
    echo 'BLOB_READ_WRITE_TOKEN=\"vercel_blob_rw_...\"' >> $ENVFILE
    echo 'NEXT_PUBLIC_SITE_URL=\"https://your-domain.com\"' >> $ENVFILE"

set -a; source "$ENVFILE"; set +a

# Guard: `vercel env pull` returns masked placeholders for Secret-type variables, so a pulled
# file can look valid while containing "[sensitive]". Seeding from one of those creates an
# admin account nobody can sign into — this project shipped that bug once already.
if grep -q '\[sensitive\]' "$ENVFILE"; then
  die "$ENVFILE contains masked values ('[sensitive]') from \`vercel env pull\`.
  Secret-type variables cannot be pulled. Use the real values, or store them as Config type:
    vercel env rm ADMIN_EMAIL production && vercel env add ADMIN_EMAIL production --type config"
fi

[[ -n "${DATABASE_URL:-}" ]] || die "DATABASE_URL is missing from $ENVFILE"
[[ "$DATABASE_URL" == postgresql://* || "$DATABASE_URL" == postgres://* ]] \
  || die "DATABASE_URL must be a PostgreSQL URL (Neon gives you one starting with postgresql://)"
[[ "$DATABASE_URL" == *sslmode=require* ]] || warn "DATABASE_URL has no ?sslmode=require — Neon will reject the connection"
[[ "$DATABASE_URL" == *-pooler* ]] || warn "DATABASE_URL is not the pooled host (-pooler). Neon may throttle serverless connections"
ok "DATABASE_URL  ${DATABASE_URL%%@*}@… (host hidden)"

[[ -n "${BLOB_READ_WRITE_TOKEN:-}" ]] || die "BLOB_READ_WRITE_TOKEN is missing from $ENVFILE
  Vercel dashboard → Storage → Create → Blob → copy the token (starts with vercel_blob_rw_)"
[[ "$BLOB_READ_WRITE_TOKEN" == vercel_blob_rw_* ]] || warn "BLOB_READ_WRITE_TOKEN does not start with vercel_blob_rw_ — double-check it"
ok "BLOB_READ_WRITE_TOKEN  ${BLOB_READ_WRITE_TOKEN:0:20}…"

[[ -n "${NEXT_PUBLIC_SITE_URL:-}" ]] || warn "NEXT_PUBLIC_SITE_URL not set — canonical/OG URLs will fall back to the request host"
ok "NEXT_PUBLIC_SITE_URL  ${NEXT_PUBLIC_SITE_URL:-<unset>}"

if [[ $CHECK_ONLY -eq 1 ]]; then
  bold "Check only — nothing was changed."
  echo "  Run without --check to apply."
  exit 0
fi

bold "2/6  Switching Prisma to PostgreSQL"
node scripts/use-postgres.mjs postgresql
npx prisma generate >/dev/null
ok "client generated for postgresql"

bold "3/6  Creating tables in Neon"
npx prisma db push --skip-generate
ok "schema in sync"

bold "4/6  Seeding content"
if npx tsx prisma/seed.ts; then ok "content seeded"; else die "Seeding failed — read the error above"; fi

bold "5/6  Verifying the build against Neon"
node --env-file="$ENVFILE" ./node_modules/.bin/next build >/tmp/go-live-build.log 2>&1 \
  || { tail -20 /tmp/go-live-build.log; die "next build failed against Neon (full log: /tmp/go-live-build.log)"; }
ok "build succeeded"

bold "6/6  Uploading assets to Vercel Blob"
node scripts/push-assets-to-blob.mjs --dry
echo
read -r -p "  Upload these files and rewrite the database? [y/N] " reply
if [[ "$reply" =~ ^[Yy]$ ]]; then
  node scripts/push-assets-to-blob.mjs
  ok "assets uploaded and database rewritten"
else
  warn "skipped — resume and screenshots will not load until you run: npm run assets:blob"
fi

cat <<'DONE'

─────────────────────────────────────────────────────────────
 Everything on the server side is ready. Last step is Vercel:

   1. git add -A && git commit -m "prepare production deploy" && git push
      (the postgresql schema change MUST be in the commit)

   2. vercel.com → Add New → Project → import the repo

   3. Project → Settings → Environment Variables, add:

        DATABASE_URL            = the same Neon pooled URL
        BLOB_READ_WRITE_TOKEN   = the same Blob token
        NEXT_PUBLIC_SITE_URL    = https://your-domain.com
        FRAME_ANCESTORS         = 'self'
        NOTIFY_EMAIL            = abhichal501@gmail.com

   4. Deploy. Then open /admin/login, sign in, and change the password.

 Full walkthrough: docs/DEPLOY-VERCEL.md
─────────────────────────────────────────────────────────────
DONE
