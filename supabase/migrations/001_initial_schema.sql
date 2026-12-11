-- ==============================================================================
-- Petal & Stem — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Timezone reference: Asia/Kolkata (IST)
-- ==============================================================================

create extension if not exists "pgcrypto";

-- 1. Categories
create table if not exists public.categories (
  id text primary key,
  name text not null,
  slug text not null unique,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 2. Products
create table if not exists public.products (
  id text primary key,
  category_id text not null references public.categories(id) on delete restrict,
  name text not null,
  slug text not null unique,
  description text not null,
  flower_type text not null,
  occasions_json jsonb not null default '[]'::jsonb,
  images_json jsonb not null default '[]'::jsonb,
  has_placeholder_image boolean not null default false,
  placeholder_label text,
  stock_count integer not null default 20 check (stock_count >= 0),
  is_available boolean not null default true,
  is_bestseller boolean not null default false,
  is_seasonal boolean not null default false,
  is_demo boolean not null default true,
  popularity_score integer not null default 50,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Product Variants (Small / Medium / Large / Single)
create table if not exists public.product_variants (
  id text primary key,
  product_id text not null references public.products(id) on delete cascade,
  size_label text not null,
  price_inr integer not null check (price_inr > 0),
  stem_count integer,
  sort_order integer not null default 0
);

-- 4. Pincodes & Delivery Charges
create table if not exists public.pincodes (
  code text primary key,
  area_name text not null,
  serviceable boolean not null default true,
  delivery_charge_inr integer not null default 0 check (delivery_charge_inr >= 0),
  same_day_eligible boolean not null default true
);

-- 5. Delivery Slots
create table if not exists public.delivery_slots (
  id text primary key,
  label text not null,
  start_hour_ist integer not null check (start_hour_ist >= 0 and start_hour_ist <= 23),
  end_hour_ist integer not null check (end_hour_ist >= 1 and end_hour_ist <= 24),
  max_capacity integer not null default 15 check (max_capacity >= 0),
  active boolean not null default true,
  sort_order integer not null default 0
);

-- 6. Holidays & Busy Dates
create table if not exists public.shop_holidays (
  id text primary key,
  date_iso text not null unique, -- YYYY-MM-DD in Asia/Kolkata
  reason text not null,
  is_closed boolean not null default true,
  daily_order_cap_override integer
);

-- 7. Discount Codes
create table if not exists public.discount_codes (
  code text primary key,
  discount_type text not null check (discount_type in ('percent', 'flat')),
  value integer not null check (value > 0),
  min_order_inr integer not null default 0,
  max_uses integer not null default 100,
  used_count integer not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  description text not null default ''
);

-- 8. Orders
create table if not exists public.orders (
  id text primary key,
  order_number text not null unique,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  fulfillment_type text not null check (fulfillment_type in ('delivery', 'pickup')),
  address_line text not null default '',
  pincode text,
  delivery_date text not null, -- YYYY-MM-DD
  slot_id text not null references public.delivery_slots(id),
  gift_message text not null default '',
  hide_price_on_receipt boolean not null default false,
  special_instructions text not null default '',
  discount_code text,
  subtotal_inr integer not null check (subtotal_inr >= 0),
  discount_inr integer not null default 0 check (discount_inr >= 0),
  delivery_charge_inr integer not null default 0 check (delivery_charge_inr >= 0),
  total_inr integer not null check (total_inr >= 0),
  status text not null check (status in ('Order Received', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled')),
  payment_status text not null check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  payment_provider text not null default 'sandbox',
  razorpay_order_id text,
  razorpay_payment_id text,
  idempotency_key text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. Order Items
create table if not exists public.order_items (
  id text primary key,
  order_id text not null references public.orders(id) on delete cascade,
  product_id text not null references public.products(id),
  product_name text not null,
  size_label text not null,
  unit_price_inr integer not null,
  quantity integer not null check (quantity > 0),
  gift_note text not null default ''
);

-- 10. Custom Enquiries
create table if not exists public.custom_enquiries (
  id text primary key,
  enquiry_type text not null,
  name text not null,
  email text not null,
  phone text not null,
  occasion text not null,
  preferred_flowers text not null default '',
  color_palette text not null default '',
  budget_range text not null,
  required_date text not null,
  instructions text not null default '',
  reference_photos_json jsonb not null default '[]'::jsonb,
  status text not null default 'New' check (status in ('New', 'Quoted', 'Confirmed', 'Completed', 'Archived')),
  created_at timestamptz not null default now()
);

-- 11. Subscriptions
create table if not exists public.subscriptions (
  id text primary key,
  plan_name text not null,
  frequency text not null check (frequency in ('weekly', 'monthly')),
  space_type text not null check (space_type in ('home', 'office')),
  price_inr integer not null check (price_inr > 0),
  flower_preferences text not null default '',
  start_date text not null,
  next_delivery_date text not null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  address_line text not null,
  pincode text not null,
  status text not null default 'active' check (status in ('active', 'paused', 'cancelled')),
  skip_next boolean not null default false,
  razorpay_subscription_id text,
  created_at timestamptz not null default now()
);

-- 12. Customer Reviews
create table if not exists public.reviews (
  id text primary key,
  product_id text references public.products(id) on delete set null,
  author_name text not null,
  occasion text not null default 'Everyday Blooms',
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  is_featured boolean not null default false,
  approved boolean not null default true,
  created_at timestamptz not null default now()
);

-- 13. Newsletter Subscribers
create table if not exists public.newsletter_subscribers (
  id text primary key,
  email text not null unique,
  subscribed_at timestamptz not null default now()
);

-- 14. Customer Accounts & Wishlists
create table if not exists public.customer_accounts (
  id text primary key,
  name text not null,
  email text not null unique,
  phone text not null default '',
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.wishlist_items (
  id text primary key,
  customer_email text not null,
  product_id text not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(customer_email, product_id)
);

-- 15. Notification Logs
create table if not exists public.notification_logs (
  id text primary key,
  order_number text,
  recipient text not null,
  channel text not null check (channel in ('email', 'whatsapp')),
  template_name text not null,
  payload_json jsonb not null default '{}'::jsonb,
  status text not null check (status in ('sent', 'sandbox_logged', 'failed')),
  error_message text,
  created_at timestamptz not null default now()
);

-- 16. Staff Profiles & Audit Logs
create table if not exists public.staff_profiles (
  id text primary key,
  name text not null,
  email text not null unique,
  role text not null check (role in ('Owner', 'Manager', 'Staff')),
  password_hash text not null,
  totp_enabled boolean not null default false,
  totp_secret text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id text primary key,
  staff_id text,
  staff_email text not null,
  staff_role text not null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  details_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 17. Site Settings (Promo Banner, Daily Order Cap)
create table if not exists public.site_settings (
  key text primary key,
  value_json jsonb not null,
  updated_at timestamptz not null default now()
);

-- ==============================================================================
-- Atomic Stock & Slot Reservation RPC (for peak-day row-level locking)
-- ==============================================================================
create or replace function public.reserve_order_inventory(
  p_delivery_date text,
  p_slot_id text,
  p_daily_cap integer,
  p_items jsonb
) returns jsonb
language plpgsql
security definer
as $$
declare
  v_slot_cap integer;
  v_slot_used integer;
  v_daily_used integer;
  v_item jsonb;
  v_prod_stock integer;
begin
  -- Lock slot row
  select max_capacity into v_slot_cap
  from public.delivery_slots
  where id = p_slot_id and active = true
  for update;

  if v_slot_cap is null then
    raise exception 'Invalid or inactive delivery slot';
  end if;

  select count(*) into v_slot_used
  from public.orders
  where delivery_date = p_delivery_date
    and slot_id = p_slot_id
    and status <> 'Cancelled'
    and payment_status <> 'failed';

  if v_slot_used >= v_slot_cap then
    raise exception 'Selected delivery time slot is full';
  end if;

  select count(*) into v_daily_used
  from public.orders
  where delivery_date = p_delivery_date
    and status <> 'Cancelled'
    and payment_status <> 'failed';

  if v_daily_used >= p_daily_cap then
    raise exception 'Daily order limit reached for %', p_delivery_date;
  end if;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    select stock_count into v_prod_stock
    from public.products
    where id = v_item->>'product_id' and is_available = true
    for update;

    if v_prod_stock is null or v_prod_stock < (v_item->>'quantity')::integer then
      raise exception 'Insufficient stock for product %', v_item->>'product_id';
    end if;

    update public.products
    set stock_count = stock_count - (v_item->>'quantity')::integer,
        is_available = case when stock_count - (v_item->>'quantity')::integer <= 0 then false else is_available end
    where id = v_item->>'product_id';
  end loop;

  return jsonb_build_object('ok', true);
end;
$$;

-- ==============================================================================
-- Row Level Security (RLS) Policies
-- ==============================================================================
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.pincodes enable row level security;
alter table public.delivery_slots enable row level security;
alter table public.shop_holidays enable row level security;
alter table public.discount_codes enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.custom_enquiries enable row level security;
alter table public.subscriptions enable row level security;
alter table public.reviews enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.customer_accounts enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.notification_logs enable row level security;
alter table public.staff_profiles enable row level security;
alter table public.audit_logs enable row level security;
alter table public.site_settings enable row level security;

-- Public read access for storefront catalog & delivery rules
create policy "Public read categories" on public.categories for select using (true);
create policy "Public read products" on public.products for select using (true);
create policy "Public read variants" on public.product_variants for select using (true);
create policy "Public read pincodes" on public.pincodes for select using (true);
create policy "Public read slots" on public.delivery_slots for select using (true);
create policy "Public read holidays" on public.shop_holidays for select using (true);
create policy "Public read approved reviews" on public.reviews for select using (approved = true);
create policy "Public read settings" on public.site_settings for select using (true);

-- Sensitive tables (orders, enquiries, staff, logs, discount_codes) are accessed via server-side service role / authenticated staff policies only.
create policy "Service role full access orders" on public.orders for all using (auth.role() = 'service_role');
create policy "Service role full access order_items" on public.order_items for all using (auth.role() = 'service_role');
create policy "Service role full access enquiries" on public.custom_enquiries for all using (auth.role() = 'service_role');
create policy "Service role full access subscriptions" on public.subscriptions for all using (auth.role() = 'service_role');
create policy "Service role full access notification_logs" on public.notification_logs for all using (auth.role() = 'service_role');
create policy "Service role full access staff" on public.staff_profiles for all using (auth.role() = 'service_role');
create policy "Service role full access audit_logs" on public.audit_logs for all using (auth.role() = 'service_role');
create policy "Service role full access discounts" on public.discount_codes for all using (auth.role() = 'service_role');
