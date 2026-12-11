# Petal & Stem — Boutique Flower E-Commerce Platform

A light, editorial, mobile-first Next.js e-commerce platform built for **Petal & Stem** (founded by Meera Nair, serving India in `₹ INR` with `Asia/Kolkata` delivery logic).

---

## 1. Tech Stack & Why Custom Next.js + Supabase

Shopify and WooCommerce were evaluated and rejected because Petal & Stem requires:
- Strict **2:00 PM IST same-day delivery cutoff** with automatic next-slot shifting
- Per-slot capacity caps, holiday/busy-date blocking, and atomic peak-day stock reservation
- Pincode-based delivery charges with a zero-fee shop pickup toggle
- Custom arrangement enquiries with drag-and-drop photo uploads
- Flexible weekly/monthly subscriptions and automated Email + WhatsApp status updates

Achieving all of these in Shopify or WooCommerce would require 5–7 paid third-party apps with fragile theme overrides and ₹6,000–₹15,000+/month in recurring plugin fees.

**Selected Stack:**
- **Frontend & API:** Next.js 15 (App Router, TypeScript), Tailwind CSS, Framer Motion, Zod
- **Database, Auth & Storage:** Supabase (PostgreSQL + Row Level Security + Storage), with a built-in local SQLite adapter (`node:sqlite`) for zero-config local development and testing
- **Payments:** Razorpay (UPI, Cards, Netbanking) with server-side HMAC-SHA256 signature verification and webhook handling (plus an explicit Sandbox Test Mode when keys are omitted)
- **Notifications:** Resend (Email) + WhatsApp Business Cloud API (template messages), with full `notification_logs` audit logging
- **Analytics & Security:** GA4 ecommerce events, honeypot + optional Cloudflare Turnstile, rate limiting, CSP/HSTS headers

---

## 2. Quick Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template
cp .env.example .env.local

# 3. Run unit tests (2:00 PM IST cutoff + server pricing)
npm test

# 4. Start development server (auto-initializes & seeds SQLite at ./data/petal_stem.db)
npm run dev
```

Visit:
- Storefront: `http://localhost:3000`
- Hidden Staff Admin: `http://localhost:3000/admin/login` (not linked in public nav, `noindex`)
  - Demo Owner: `meera@petalandstem.in` / `ChangeMeOwner2026!` (override via `.env.local`)

---

## 3. Switching to Production Supabase & Live Keys

1. Create a Supabase project and run [001_initial_schema.sql](supabase/migrations/001_initial_schema.sql) in the Supabase SQL Editor.
2. Fill `.env.local` (or Vercel Environment Variables) using `.env.example`:
   - `DATABASE_DRIVER=supabase`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `PAYMENT_MODE=razorpay`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
   - `EMAIL_MODE=resend`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`
   - `WHATSAPP_MODE=cloud_api`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`
   - `NEXT_PUBLIC_GA4_MEASUREMENT_ID`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`
   - Strong random `ADMIN_SESSION_SECRET` and updated staff passwords.
3. Configure Razorpay Webhook URL to `https://<your-domain>/api/webhooks/razorpay` for `payment.captured` and `payment.failed`.

---

## 4. Daily Database Backup Plan

- **Supabase Pro / Automated Backups:** Enable Supabase Daily Automated Backups (point-in-time recovery recommended before Valentine's Day / wedding peak season).
- **Weekly Manual Export:** From `/admin` → *Overview*, click **Export Sales CSV** to archive order & revenue ledgers off-site; run `pg_dump` via scheduled GitHub Action into encrypted private storage as a secondary cold backup.

---

## 5. Deployment (Vercel)

1. Push repository to GitHub and import into Vercel.
2. Add all production environment variables from `.env.example`.
3. Verify `robots.txt` (`Disallow: /admin`) and `sitemap.xml` after deploy, and run a ₹1 live Razorpay test order before opening to customers.
