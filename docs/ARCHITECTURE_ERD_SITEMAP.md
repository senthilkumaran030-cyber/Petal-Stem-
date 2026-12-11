# Petal & Stem — Architecture, ERD, Sitemap & Design Tokens

## 1. Stack Evaluation & Recommendation

**Decision:** Custom Next.js (App Router, TypeScript) + Tailwind CSS + Framer Motion + Supabase + Razorpay + Resend + WhatsApp Business Cloud API.

| Criterion | Shopify / WooCommerce | Custom Next.js + Supabase Stack |
| --- | --- | --- |
| **2:00 PM IST Same-Day Cutoff & Slot Capacities** | Requires multiple paid apps (Delivery Date Picker, Slot Limiter, Cutoffs) with fragile theme overrides | Built server-side in `Asia/Kolkata` with atomic SQL slot reservation & holiday/busy-date blocking |
| **Pincode Serviceability & Tiered Fees** | Needs paid shipping-rate plugins or carrier apps | Native `pincodes` table with live checkout lookup and server-side total recalculation |
| **Custom Orders + Photo Uploads + Subscriptions** | Needs separate form builder, upload storage, and subscription plugins (high monthly recurring fees) | Unified Supabase Storage + PostgreSQL + Razorpay Subscriptions/Orders |
| **WhatsApp & Email Status Pipeline** | Third-party webhook glue (Zapier/Interakt) | Native status transition handler writing audit/notification logs directly to admin |
| **Ongoing TCO for a 6-Year Boutique** | ₹6,000–₹15,000+/month in plugins + platform fees | Free/low-tier Vercel + Supabase + pay-as-you-go Razorpay/Resend/WhatsApp |

---

## 2. Database Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    categories ||--o{ products : "organizes"
    products ||--o{ product_variants : "has sizes"
    products ||--o{ reviews : "receives"
    products ||--o{ wishlist_items : "saved in"
    orders ||--o{ order_items : "contains"
    products ||--o{ order_items : "ordered as"
    pincodes ||--o{ orders : "delivery zone"
    delivery_slots ||--o{ orders : "scheduled in"
    discount_codes ||--o{ orders : "applied to"
    orders ||--o{ notification_logs : "triggers"
    staff_profiles ||--o{ audit_logs : "performs"

    categories {
        text id PK
        text name
        text slug UK
        text description
        int sort_order
    }
    products {
        text id PK
        text category_id FK
        text name
        text slug UK
        text description
        text flower_type
        text occasions_json
        text images_json
        boolean has_placeholder_image
        int stock_count
        boolean is_available
        boolean is_bestseller
        boolean is_seasonal
        boolean is_demo
        int popularity_score
        timestamptz created_at
    }
    product_variants {
        text id PK
        text product_id FK
        text size_label
        int price_inr
        int stem_count
    }
    pincodes {
        text code PK
        text area_name
        boolean serviceable
        int delivery_charge_inr
        boolean same_day_eligible
    }
    delivery_slots {
        text id PK
        text label
        int start_hour_ist
        int end_hour_ist
        int max_capacity
        boolean active
    }
    orders {
        text id PK
        text order_number UK
        text customer_name
        text customer_email
        text customer_phone
        text fulfillment_type
        text address_line
        text pincode
        text delivery_date
        text slot_id FK
        text gift_message
        boolean hide_price_on_receipt
        text special_instructions
        text discount_code
        int subtotal_inr
        int discount_inr
        int delivery_charge_inr
        int total_inr
        text status
        text payment_status
        text payment_provider
        text razorpay_order_id
        text razorpay_payment_id
        text idempotency_key UK
        timestamptz created_at
    }
    custom_enquiries {
        text id PK
        text enquiry_type
        text name
        text email
        text phone
        text occasion
        text preferred_flowers
        text color_palette
        text budget_range
        text required_date
        text instructions
        text reference_photos_json
        text status
        timestamptz created_at
    }
    subscriptions {
        text id PK
        text plan_name
        text frequency
        text space_type
        int price_inr
        text flower_preferences
        text start_date
        text next_delivery_date
        text customer_name
        text customer_email
        text customer_phone
        text address_line
        text pincode
        text status
        text razorpay_subscription_id
        timestamptz created_at
    }
```

---

## 3. Complete Sitemap

- **Storefront Core:** `/`, `/shop`, `/category/[slug]`, `/products/[slug]`
- **Boutique Services:** `/wedding-events`, `/custom-orders`, `/subscriptions`
- **Brand & Trust:** `/about`, `/gallery`, `/reviews`, `/contact`, `/faq`
- **Shopping & Post-Purchase:** `/cart`, `/checkout`, `/order-confirmation/[orderNumber]`, `/track-order`
- **Customer Account:** `/login`, `/register`, `/account`, `/wishlist`
- **Legal Policies:** `/privacy-policy`, `/terms`, `/shipping-policy`, `/return-refund-policy`
- **Hidden Staff Area (`noindex`, unlinked from public nav):** `/admin`, `/admin/login`
- **System & SEO:** `/sitemap.xml`, `/robots.txt`, `404` (`not-found.tsx`), `error.tsx`

---

## 4. Design Tokens & WCAG AA Contrast Matrix

| Token | Hex | Usage |
| --- | --- | --- |
| `blush-pink` | `#F8DCE7` | Hero/promo accents, subtle pill badges, soft section highlights |
| `soft-rose` | `#ECA1BA` | Decorative borders, botanical accents, hover underlines (**never small body text on light bg**) |
| `sage-green` | `#A8B99A` | Decorative dividers, progress rings, icons (**never small text on light bg**) |
| `deep-botanical` | `#355B43` | Primary brand ink, headings, primary CTAs, nav links (`~7.9:1` on Pure White, `~7.5:1` on Warm Cream — **WCAG AAA**) |
| `botanical-charcoal` | `#24382B` | High-legibility body copy (`~12.1:1` on Warm Cream — **WCAG AAA**) |
| `warm-cream` | `#FFF9F1` | Primary page canvas |
| `pure-white` | `#FFFFFF` | Cards, sticky nav, checkout panels, modals |
| `soft-beige` | `#F4EDE3` | Alternating editorial bands, image frames, placeholder cards |
| `light-grey` | `#F5F5F2` | Input backgrounds, subtle hairline borders (`#E3DDD3` border tone) |

- **Typography:** Headings `Playfair Display` (weight 400–700) + `Cormorant Garamond` accents; Body & Buttons `DM Sans` (weight 400–700), `display: swap`.
- **Theme Policy:** Light theme only across every single route, modal, drawer, and admin view.
