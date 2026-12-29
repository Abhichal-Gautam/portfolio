# Payments — evaluation and decision

## Verdict: do not implement a payment gateway

A portfolio whose purpose is hiring and client enquiry has no transaction to process. Adding checkout would:

- create a **PCI-adjacent attack surface** (webhooks, verified signatures, refunds, reconciliation) for zero revenue;
- require business/KYC onboarding with Razorpay or Stripe that most individuals cannot complete for a site that sells nothing;
- invite the "fake premium" pattern the brief explicitly warns against.

**No payment code ships in this build.** `SiteSetting.paymentsEnabled` exists and is hard-pinned to `false` in
`saveSettingsAction`, so there is no half-built checkout that could be switched on by accident.

## The one thing that *is* wired for payments

The architecture is payment-ready in the places that matter, so adding checkout later is additive rather than a
rewrite:

| Requirement | Existing building block |
| --- | --- |
| Order/transaction records | New Prisma models follow the same pattern as `ResumeFile` (status, timestamps, checksum) |
| Secure server-side verification | Existing pattern: all mutations are server actions/route handlers with Zod validation and session/origin checks |
| Webhook endpoint | Route handler directory already exists (`app/api/*`), with `no-store` headers and origin control |
| Secret management | `.env` + `next.config.mjs` never expose server secrets to the client bundle |
| Emailing receipts | `lib/mail.ts` already wraps nodemailer with graceful "SMTP not configured" degradation |
| Analytics of conversion | `AnalyticsEvent.type` is an open string — add `checkout_started` / `purchase` |
| Admin visibility | Admin shell already has a module-per-domain layout; a "Payments" page slots beside Résumé |

## When it becomes justified

Only if you introduce one of:

1. **Paid 1:1 consultation or dashboard review** (fixed fee, calendar-based)
2. **A digital product** — e.g. an Excel/Power BI template pack, a cleaned dataset, a course
3. **Freelance deposits / milestone invoices**

## Recommended path when that happens

**India-first: Razorpay.** UPI, cards, netbanking and wallets in one integration; INR settlement; supports
subscriptions and payment links. Use Stripe only for genuinely international pricing.

**Non-negotiable implementation rules**

1. **Never touch card data.** Use hosted checkout or the provider's JS SDK; the server only ever sees tokens/IDs.
2. **Verify every payment server-side** — Razorpay: HMAC-SHA256 of `order_id|payment_id` with your key secret;
   Stripe: verify the `Stripe-Signature` header against the raw body with the webhook secret.
3. **Webhooks are the source of truth**, and must be **idempotent** (store the event ID, ignore repeats) because
   providers retry.
4. **Amounts in minor units** (paise/cents) as integers — never floats.
5. **Explicit state machine**: `created → pending → paid → fulfilled → refunded | failed`, with every transition logged.
6. **Reconcile daily** against the provider's settlement report; alert on mismatches.
7. **Refunds** require an admin action plus a stored reason and the provider's refund ID.
8. **Secrets**: `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` in env only; the key *secret*
   never reaches the browser.
9. **Legal**: publish refund, cancellation and contact terms before taking money; GST registration may apply.
10. **Gate the feature**: keep `paymentsEnabled = false` until a real product exists and each of the above is tested
    in the provider's test mode.

## Effort estimate (for planning only)

| Scope | Work |
| --- | --- |
| Single fixed-price product + hosted checkout + webhook + receipt email | ~2–3 days |
| Plus admin order management, refunds, reconciliation | ~4–5 days |
| Plus GST invoices / subscriptions | ~1–2 weeks |

Do not start this until there is something to sell.
