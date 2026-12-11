# Client Supply Checklist — Items Meera Must Provide Before Go-Live

All technical scaffolding is ready. Before switching from Sandbox/Demo mode to live customer orders, please supply the following:

## 1. Shop & Business Details (Replace Placeholders)
- [ ] Exact storefront street address, landmark, and Google Maps pin URL
- [ ] Confirmed daily opening & closing hours
- [ ] Official business phone number, WhatsApp number, and `@instagram` handle
- [ ] Shop domain name (e.g., `petalandstem.in`) and sender email (`orders@petalandstem.in`)
- [ ] Delivery pincode list (`code`, `area_name`, `delivery_charge_inr`, `same_day_eligible`)
- [ ] Annual holiday calendar & Valentine's/Mother's Day daily order caps

## 2. Real Inventory & Licensed Photography
- [ ] Replace the **34 demo seed products** (marked `Demo` in `/admin`) with Meera's real prices, stem counts, and descriptions.
- [ ] **Missing Photo Categories (currently using labelled neutral placeholders):**
  1. Potted Plants (Peace Lily, Jade, Money Plant)
  2. Chocolates (Truffle & Praline gift boxes)
  3. Greeting Cards
  4. Decorative Vases
  5. Meera Nair / Studio workbench portrait for *About Us*
- [ ] **Held Third-Party Wedding Photos (`01–07`, `40` in Asset Audit):** Confirm ownership/licence or provide genuine Petal & Stem wedding photos before publishing them. (See `docs/ASSET_AUDIT.md`.)
- [ ] Replace the 24 Pexels stock images over time with authentic Petal & Stem photography.

## 3. Third-Party Accounts & API Keys
- [ ] **Supabase:** Project URL, Anon Key, Service Role Key (for production Postgres + Storage)
- [ ] **Razorpay:** Live Key ID, Key Secret, and Webhook Secret (KYC verified)
- [ ] **Resend (or Brevo):** Verified sending domain + API key
- [ ] **WhatsApp Business Cloud API:** Meta Business verified Phone Number ID, Permanent Token, and approved templates (`petal_order_confirmed`, `petal_order_status_update`)
- [ ] **Google Analytics 4:** `G-XXXXXXXXXX` Measurement ID
- [ ] **Cloudflare Turnstile (optional):** Site Key & Secret Key for extra bot protection
- [ ] Change default staff passwords in `/admin` and optionally enable 2FA for Owner/Manager accounts.
