# Security

## Threat model

The realistic risks for a personal portfolio with an admin panel:

| Threat | Impact | Control |
| --- | --- | --- |
| Someone finds `/admin` and edits content | Reputation damage, spam content | Session auth + edge redirect + DB-verified session on every request |
| Credential stuffing / brute force on login | Account takeover | 6 attempts / 10 min per IP, 15-min lockout, uniform timing on unknown emails |
| XSS via contact form or CMS fields | Session theft, defacement | React auto-escaping, no `dangerouslySetInnerHTML` except JSON-LD (escaped), CSP |
| SQL injection | Data loss | Prisma parameterised queries only — no raw SQL anywhere |
| Malicious file upload (web shell) | RCE | Magic-byte validation, extension allowlist, files served by a route handler with `Content-Security-Policy: sandbox` and `nosniff`, never executed by the server |
| Path traversal on media URLs | Source/`.env` disclosure | Strict regex on the served path + `resolveStoragePath()` rejects `..`, absolute paths and anything outside `./storage` |
| Cross-site request forgery | Silent state changes | `SameSite=Lax` cookies, `Origin` check on public API mutations, Next.js Server Action origin verification |
| Comment/message spam | Inbox flooding | Honeypot field, submit-time trap, duplicate suppression, heuristic scoring, IP rate limit |
| PII leak through analytics | Privacy harm | First-party only, bot filtering, no third-party scripts, no cross-site identifiers |
| CSV export formula injection | Malicious Excel payload | Cells beginning `= + - @` are neutralised on export |
| Secret leakage | Full compromise | All secrets in env vars; `.env` git-ignored; no key in client bundle |

## Implemented controls

**Authentication & sessions**
- bcrypt (cost 12) password hashes; password policy enforced on change (10+ chars, upper, lower, digit)
- 32-byte random session token in an `httpOnly`, `SameSite=Lax`, `Secure`-in-production cookie; only its SHA-256 hash is stored
- 7-day expiry, expired sessions purged on login, "sign out everywhere" via password change
- Forged/expired/deactivated-admin cookies fail closed (verified in the test suite: `GET /admin` with a bogus cookie → 307 to login)

**Authorization**
- `middleware.ts` rejects unauthenticated `/admin/*` at the edge; `requireAdmin()` re-checks against the database inside every protected layout, page, server action and the CSV export route — defence in depth, because middleware cannot query Prisma on the edge
- Admin responses carry `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store`

**Input validation**
- Every write goes through a Zod schema (`lib/validation.ts`) — lengths, formats, enums, `YYYY-MM` date shapes, and http(s)-only URLs (blocks `javascript:`/`data:` in stored links)
- Control characters stripped from free text; interests/highlights converted to JSON arrays with a length cap

**Transport & headers** (`next.config.mjs`)
- CSP (`default-src 'self'`, no inline scripts beyond the theme bootstrap, `object-src 'none'`,
  `frame-ancestors 'self' https://*.e2b.app https://*.arena.ai`)
- `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy` locking camera/mic/geolocation, HSTS (2 years, preload), `poweredByHeader: false`
- API routes are `no-store` by default

**Rate limiting**
- Contact: 5 per 10 minutes per IP, escalating to a 30-minute block
- Analytics: 120 events/minute per IP
- Résumé download: 30/minute per IP
- Login: 6 per 10 minutes, 15-minute lockout

**File handling**
- PDF/PNG/JPG/WEBP only, detected by signature bytes rather than the browser's `Content-Type`
- 8 MB cap; uploads stored outside `public/` and streamed through `/api/media/[...path]` with `immutable` caching
- Upload paths are generated server-side (`timestamp-uuid-name.ext`) — user input never becomes a filesystem path

## Not covered — read before production

1. **Rate limiting is in-memory.** Correct for a single long-lived Node process; behind multiple instances/serverless it
   must move to Redis/Upstash or a Postgres table. Interface is isolated in `lib/rate-limit.ts`.
2. **No 2FA.** Adding TOTP would need an authenticator flow; single-admin portfolios often accept the trade-off.
3. **CSRF tokens are not double-submitted.** Protection relies on `SameSite=Lax` + origin checks + Server Action origin
   verification. Sufficient today; add synchroniser tokens if the admin UI ever accepts cross-site embedding.
4. **No WAF/CDN rate limiting.** Put Cloudflare (or similar) in front for volumetric attacks.
5. **RBAC is coarse.** The `role` column exists, but every authenticated admin currently has full access. Enforcing
   `EDITOR` scoping is a contained change in `requireAdmin()`.
6. **Single admin account.** Multi-admin needs invite/reset flows and per-user audit review.
7. **Uploads are not virus-scanned.** Add ClamAV or a scanning API if you accept files from anyone other than yourself
   (currently only you can upload).
8. **Backups are not encrypted.** Encrypt the archive or use an encrypted bucket if the database leaves your host.

## Operational checklist for launch

- [ ] `NODE_ENV=production`, `NEXT_PUBLIC_SITE_URL` set to the real origin (drives canonical URLs and CSP-host-dependent checks)
- [ ] Strong unique admin password; `ADMIN-CREDENTIALS.txt` deleted after first login
- [ ] `.env` present on the server only (never committed); rotate `SMTP_PASSWORD` if it ever touched a repo
- [ ] HTTPS terminated (HSTS is preloaded — do not enable on a HTTP-only host)
- [ ] Postgres reachable over TLS (`sslmode=require`)
- [ ] Nightly backups verified by actually restoring one into a scratch database
- [ ] `npm test` and `node scripts/smoke.mjs` green on the deployed URL

## Clickjacking: why `frame-ancestors` replaced `X-Frame-Options`

The first build sent `X-Frame-Options: SAMEORIGIN`, which is correct for a standalone production site — and it made the
hosted sandbox preview render as a blank frame, because those preview panels embed the app inside an iframe on another
origin.

The fix keeps the protection but expresses it where it belongs:

| | Before | Now |
| --- | --- | --- |
| Framing policy | `X-Frame-Options: SAMEORIGIN` + `frame-ancestors 'self'` | `frame-ancestors 'self' https://*.e2b.app https://*.arena.ai` |
| `X-Frame-Options` | always sent | only sent when the ancestor list is exactly `'self'` |

`X-Frame-Options` cannot express a list — a browser that sees both would enforce `SAMEORIGIN` and ignore the CSP list,
so the two must not contradict each other. The smoke suite now asserts that they agree.

**Harden for your own domain.** Set one environment variable and the header set reverts to the strict form:

```bash
FRAME_ANCESTORS="'self'"
```

Rebuild after changing it (`next.config.mjs` reads it at build time). With that set, `X-Frame-Options: SAMEORIGIN`
returns automatically and no third-party origin can frame the site. Nothing else about the site depends on the value.
