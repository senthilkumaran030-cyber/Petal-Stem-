# Petal & Stem — Honest Status Report, Integration Matrix & Load Test

## 1. Integration Status

| Integration | Status | Verification Notes |
| --- | --- | --- |
| **Next.js App Router + Tailwind + Framer Motion** | **Working (tested)** | All 25 storefront/policy/SEO routes + `/admin` + `/admin/login` + 404 build and return expected HTTP status codes. |
| **Database (Local SQLite Adapter)** | **Working (tested)** | Auto-creates schema and seeds 9 categories, 34 products, 10 pincodes, 4 delivery slots, 2 holidays, 3 discount codes, 4 reviews, 3 staff roles, and sample orders/subscriptions. Atomic `BEGIN IMMEDIATE` stock/slot locking tested. |
| **Supabase (PostgreSQL + RLS + Storage)** | **Built, needs client keys** | Schema, RLS policies, and `reserve_order_inventory` RPC written in `supabase/migrations/001_initial_schema.sql`; server client in `src/lib/db/index.ts`. Requires `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `DATABASE_DRIVER=supabase`. |
| **Razorpay Payments & Webhooks** | **Working (Sandbox tested) · Built, needs client keys (Live)** | Server-side order creation, HMAC-SHA256 signature verification (`/api/checkout/verify`), webhook handler (`/api/webhooks/razorpay`), and failure stock-restoration tested in Sandbox Mode. Needs live Razorpay keys for real UPI/Card charges. |
| **Resend Email Notifications** | **Built, needs client keys** | Resend REST integration active when `EMAIL_MODE=resend` + `RESEND_API_KEY`; in sandbox mode, logs full payloads honestly as `sandbox_logged` in `notification_logs`. |
| **WhatsApp Business Cloud API** | **Built, needs client keys** | Cloud API template dispatch active when `WHATSAPP_MODE=cloud_api` + token/phone ID; logs payloads honestly as `sandbox_logged` in sandbox mode. |
| **GA4 Ecommerce Events** | **Built, needs client keys** | `view_item`, `add_to_cart`, `begin_checkout`, and `purchase` instrumented in `src/lib/analytics.ts`; activates when `NEXT_PUBLIC_GA4_MEASUREMENT_ID` is supplied. |
| **Cloudflare Turnstile Bot Protection** | **Built, needs client keys** | Honeypot + per-IP rate limiting active now; Turnstile siteverify activates when `TURNSTILE_SECRET_KEY` is supplied. |
| **Instagram Feed Integration** | **Built (Curated Fallback)** | Curated `@petalandstem.blr` studio gallery grid implemented with audited local WebP/AVIF assets; live Graph API token can be wired when client supplies Business IG credentials. |

---

## 2. Definition of Done Verification

| Requirement | Status | Evidence |
| --- | --- | --- |
| Every page loads & links resolve | **Pass** | Verified HTTP 200 across all 25 public/SEO/auth routes, 307 redirect on unauthenticated `/admin`, and 404 on unknown paths against `next start`. |
| Products come from real database | **Pass** | `GET /api/health` and storefront pages query SQLite DB (`34` products, `9` categories). |
| Filters, live search, sort, URL sync | **Pass** | `GET /api/products?q=peony` verified; `ShopCatalogClient` syncs category, occasion, flower, price, availability, and sort to URL. |
| Cart maths & server-side checkout totals | **Pass** | Verified in `tests/pricing.test.ts` (2/2 passing) and live `/api/checkout/create-order`. |
| Payment signature verification & idempotency | **Pass** | Verified idempotent replay + Sandbox HMAC verification (`PS-2026-F9DB3C`) against live server. |
| 2:00 PM IST cutoff & delivery restrictions | **Pass** | Verified in `tests/delivery-engine.test.ts` (8/8 passing: 1:59 PM, 2:00 PM, 2:01 PM, midnight, holiday tomorrow, full slot, non-IST device timezone, unserviceable pincode). |
| Custom orders & sanitized photo uploads | **Pass** | Spoofed HTML-as-PNG upload rejected with `400`; valid PNG header accepted and stored with randomized UUID filename. |
| Subscriptions (Weekly/Monthly + Pause/Skip/Cancel) | **Pass** | Subscription creation and `skip` cycle verified via live `/api/subscriptions` & `/api/subscriptions/[id]`. |
| Order tracking & notification logging | **Pass** | `/api/orders/track` verifies Order ID + phone/email and returns status + notification logs. |
| Hidden Admin Dashboard + RBAC + Audit Logs | **Pass** | `/admin` disallowed in `robots.txt` & `noindex`; Staff `403` on product delete verified; Owner status update & CSV export verified. |
| Security headers (CSP, HSTS, X-Frame-Options) | **Pass** | Verified response headers on `next start`. |
| TypeScript & ESLint | **Pass** | `tsc --noEmit` and `eslint` passed with 0 errors and 0 warnings. |
| Mobile Lighthouse 90+ measurement | **Not Run (Needs Browser Audit)** | Lighthouse CLI / headless Chrome audit was not executed in this terminal environment; run Lighthouse mobile on deployed Vercel preview URL before launch. |

---

## 3. Peak-Day Burst Load Test Result

- **Command:** 25 concurrent HTTP requests alternating `/api/products` (34-product catalog query) and `/api/delivery/check?pincode=560038` against `next start` (`127.0.0.1:3099`).
- **Observed Result:** **213 ms total wall-clock time**, **0 failures (100% HTTP 200)**.
- **Peak-Day Protections Implemented:** Atomic `BEGIN IMMEDIATE` / PostgreSQL `FOR UPDATE` stock & slot locking, configurable global daily order cap (`60` default, adjustable in `/admin`), per-slot capacities, busy-date blocking, and automatic sold-out badges.
