import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { hashPassword } from '../auth';
import {
  SEED_CATEGORIES,
  SEED_DISCOUNTS,
  SEED_HOLIDAYS,
  SEED_PINCODES,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  SEED_SLOTS,
} from '../seed-data';
import type {
  AuditLog,
  Category,
  CustomEnquiry,
  DeliverySlot,
  DiscountCode,
  NotificationLog,
  Order,
  OrderItem,
  OrderStatus,
  PaymentStatus,
  PincodeRule,
  Product,
  ProductImage,
  ProductVariant,
  Review,
  ShopHoliday,
  SiteSettings,
  StaffRole,
  SubscriptionRecord,
} from '../types';
import { addDaysIst, getIstClock } from '../delivery-engine';

let dbInstance: DatabaseSync | null = null;

function openSqlite(): DatabaseSync {
  if (dbInstance) return dbInstance;
  const { DatabaseSync: SqliteDb } = eval('require')('node:sqlite') as typeof import('node:sqlite');
  let targetPath = process.env.LOCAL_SQLITE_PATH
    ? path.resolve(process.cwd(), process.env.LOCAL_SQLITE_PATH)
    : path.resolve(process.cwd(), 'data', 'petal_stem.db');

  // Vercel serverless bundles are read-only outside os.tmpdir() (/tmp)
  if (process.env.VERCEL) {
    const rel = path.relative(process.cwd(), targetPath);
    const insideCwd = rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
    if (insideCwd) {
      targetPath = path.join(os.tmpdir(), path.basename(targetPath) || 'petal_stem.db');
    }
  }

  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  const db = new SqliteDb(targetPath);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  ensureSchemaAndSeed(db);
  dbInstance = db;
  return db;
}

function ensureSchemaAndSeed(db: DatabaseSync) {
  db.exec(`
    create table if not exists categories (
      id text primary key,
      name text not null,
      slug text not null unique,
      description text not null default '',
      sort_order integer not null default 0
    );

    create table if not exists products (
      id text primary key,
      category_id text not null references categories(id),
      name text not null,
      slug text not null unique,
      description text not null,
      flower_type text not null,
      occasions_json text not null default '[]',
      images_json text not null default '[]',
      has_placeholder_image integer not null default 0,
      placeholder_label text,
      stock_count integer not null default 20,
      is_available integer not null default 1,
      is_bestseller integer not null default 0,
      is_seasonal integer not null default 0,
      is_demo integer not null default 1,
      popularity_score integer not null default 50,
      created_at text not null
    );

    create table if not exists product_variants (
      id text primary key,
      product_id text not null references products(id) on delete cascade,
      size_label text not null,
      price_inr integer not null,
      stem_count integer,
      sort_order integer not null default 0
    );

    create table if not exists pincodes (
      code text primary key,
      area_name text not null,
      serviceable integer not null default 1,
      delivery_charge_inr integer not null default 0,
      same_day_eligible integer not null default 1
    );

    create table if not exists delivery_slots (
      id text primary key,
      label text not null,
      start_hour_ist integer not null,
      end_hour_ist integer not null,
      max_capacity integer not null default 15,
      active integer not null default 1,
      sort_order integer not null default 0
    );

    create table if not exists shop_holidays (
      id text primary key,
      date_iso text not null unique,
      reason text not null,
      is_closed integer not null default 1,
      daily_order_cap_override integer
    );

    create table if not exists discount_codes (
      code text primary key,
      discount_type text not null,
      value integer not null,
      min_order_inr integer not null default 0,
      max_uses integer not null default 100,
      used_count integer not null default 0,
      expires_at text,
      active integer not null default 1,
      description text not null default ''
    );

    create table if not exists orders (
      id text primary key,
      order_number text not null unique,
      customer_name text not null,
      customer_email text not null,
      customer_phone text not null,
      fulfillment_type text not null,
      address_line text not null default '',
      pincode text,
      delivery_date text not null,
      slot_id text not null,
      gift_message text not null default '',
      hide_price_on_receipt integer not null default 0,
      special_instructions text not null default '',
      discount_code text,
      subtotal_inr integer not null,
      discount_inr integer not null default 0,
      delivery_charge_inr integer not null default 0,
      total_inr integer not null,
      status text not null,
      payment_status text not null,
      payment_provider text not null default 'sandbox',
      razorpay_order_id text,
      razorpay_payment_id text,
      idempotency_key text unique,
      created_at text not null,
      updated_at text not null
    );

    create table if not exists order_items (
      id text primary key,
      order_id text not null references orders(id) on delete cascade,
      product_id text not null,
      product_name text not null,
      size_label text not null,
      unit_price_inr integer not null,
      quantity integer not null,
      gift_note text not null default ''
    );

    create table if not exists custom_enquiries (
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
      reference_photos_json text not null default '[]',
      status text not null default 'New',
      created_at text not null
    );

    create table if not exists subscriptions (
      id text primary key,
      plan_name text not null,
      frequency text not null,
      space_type text not null,
      price_inr integer not null,
      flower_preferences text not null default '',
      start_date text not null,
      next_delivery_date text not null,
      customer_name text not null,
      customer_email text not null,
      customer_phone text not null,
      address_line text not null,
      pincode text not null,
      status text not null default 'active',
      skip_next integer not null default 0,
      razorpay_subscription_id text,
      created_at text not null
    );

    create table if not exists reviews (
      id text primary key,
      product_id text,
      author_name text not null,
      occasion text not null default 'Everyday Blooms',
      rating integer not null,
      comment text not null,
      is_featured integer not null default 0,
      approved integer not null default 1,
      created_at text not null
    );

    create table if not exists newsletter_subscribers (
      id text primary key,
      email text not null unique,
      subscribed_at text not null
    );

    create table if not exists customer_accounts (
      id text primary key,
      name text not null,
      email text not null unique,
      phone text not null default '',
      password_hash text not null,
      created_at text not null
    );

    create table if not exists wishlist_items (
      id text primary key,
      customer_email text not null,
      product_id text not null references products(id) on delete cascade,
      created_at text not null,
      unique(customer_email, product_id)
    );

    create table if not exists notification_logs (
      id text primary key,
      order_number text,
      recipient text not null,
      channel text not null,
      template_name text not null,
      payload_json text not null default '{}',
      status text not null,
      error_message text,
      created_at text not null
    );

    create table if not exists staff_profiles (
      id text primary key,
      name text not null,
      email text not null unique,
      role text not null,
      password_hash text not null,
      totp_enabled integer not null default 0,
      totp_secret text,
      active integer not null default 1,
      created_at text not null
    );

    create table if not exists audit_logs (
      id text primary key,
      staff_id text,
      staff_email text not null,
      staff_role text not null,
      action text not null,
      entity_type text not null,
      entity_id text not null,
      details_json text not null default '{}',
      created_at text not null
    );

    create table if not exists site_settings (
      key text primary key,
      value_json text not null,
      updated_at text not null
    );
  `);

  const countRow = db.prepare('select count(*) as cnt from categories').get() as { cnt: number };
  if (countRow.cnt > 0) return;

  const nowIso = new Date().toISOString();
  const todayIst = getIstClock().dateIso;
  const tomorrowIst = addDaysIst(todayIst, 1);

  const insertCat = db.prepare(
    'insert into categories (id, name, slug, description, sort_order) values (?, ?, ?, ?, ?)'
  );
  for (const c of SEED_CATEGORIES) {
    insertCat.run(c.id, c.name, c.slug, c.description, c.sort_order);
  }

  const insertProd = db.prepare(
    `insert into products (id, category_id, name, slug, description, flower_type, occasions_json, images_json,
      has_placeholder_image, placeholder_label, stock_count, is_available, is_bestseller, is_seasonal, is_demo, popularity_score, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 1, ?, ?)`
  );
  const insertVar = db.prepare(
    'insert into product_variants (id, product_id, size_label, price_inr, stem_count, sort_order) values (?, ?, ?, ?, ?, ?)'
  );

  SEED_PRODUCTS.forEach((p, idx) => {
    const images: ProductImage[] = p.image_slug
      ? [
          {
            slug: p.image_slug,
            alt: p.image_alt ?? p.name,
            width: p.image_width ?? 1200,
            height: p.image_height ?? 1600,
          },
        ]
      : [];
    const createdAt = new Date(Date.now() - (SEED_PRODUCTS.length - idx) * 86400000).toISOString();
    insertProd.run(
      p.id,
      p.category_id,
      p.name,
      p.slug,
      p.description,
      p.flower_type,
      JSON.stringify(p.occasions),
      JSON.stringify(images),
      p.has_placeholder_image ? 1 : 0,
      p.placeholder_label,
      p.stock_count,
      p.is_bestseller ? 1 : 0,
      p.is_seasonal ? 1 : 0,
      p.popularity_score,
      createdAt
    );
    p.variants.forEach((v, vIdx) => {
      insertVar.run(
        `${p.id}-var-${vIdx + 1}`,
        p.id,
        v.size_label,
        v.price_inr,
        v.stem_count,
        vIdx + 1
      );
    });
  });

  const insertPin = db.prepare(
    'insert into pincodes (code, area_name, serviceable, delivery_charge_inr, same_day_eligible) values (?, ?, ?, ?, ?)'
  );
  for (const pin of SEED_PINCODES) {
    insertPin.run(pin.code, pin.area_name, pin.serviceable ? 1 : 0, pin.delivery_charge_inr, pin.same_day_eligible ? 1 : 0);
  }

  const insertSlot = db.prepare(
    'insert into delivery_slots (id, label, start_hour_ist, end_hour_ist, max_capacity, active, sort_order) values (?, ?, ?, ?, ?, ?, ?)'
  );
  for (const slot of SEED_SLOTS) {
    insertSlot.run(slot.id, slot.label, slot.start_hour_ist, slot.end_hour_ist, slot.max_capacity, slot.active ? 1 : 0, slot.sort_order);
  }

  const insertHol = db.prepare(
    'insert into shop_holidays (id, date_iso, reason, is_closed, daily_order_cap_override) values (?, ?, ?, ?, ?)'
  );
  for (const h of SEED_HOLIDAYS) {
    insertHol.run(h.id, h.date_iso, h.reason, h.is_closed ? 1 : 0, h.daily_order_cap_override);
  }

  const insertDisc = db.prepare(
    'insert into discount_codes (code, discount_type, value, min_order_inr, max_uses, used_count, expires_at, active, description) values (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  for (const d of SEED_DISCOUNTS) {
    insertDisc.run(d.code, d.discount_type, d.value, d.min_order_inr, d.max_uses, d.used_count, d.expires_at, d.active ? 1 : 0, d.description);
  }

  const insertRev = db.prepare(
    'insert into reviews (id, product_id, author_name, occasion, rating, comment, is_featured, approved, created_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  for (const r of SEED_REVIEWS) {
    insertRev.run(r.id, r.product_id, r.author_name, r.occasion, r.rating, r.comment, r.is_featured ? 1 : 0, r.approved ? 1 : 0, nowIso);
  }

  // Site settings
  const insertSetting = db.prepare('insert into site_settings (key, value_json, updated_at) values (?, ?, ?)');
  insertSetting.run('daily_order_cap', JSON.stringify(60), nowIso);
  insertSetting.run(
    'promo_banner',
    JSON.stringify({
      enabled: true,
      text: 'Fresh seasonal blooms · Same-day delivery on orders before 2:00 PM IST · Use BLOOM10 for 10% off ₹999+',
      code: 'BLOOM10',
      href: '/shop?seasonal=true',
    }),
    nowIso
  );

  // Staff Profiles (Owner, Manager, Staff)
  const insertStaff = db.prepare(
    'insert into staff_profiles (id, name, email, role, password_hash, totp_enabled, totp_secret, active, created_at) values (?, ?, ?, ?, ?, 0, null, 1, ?)'
  );
  insertStaff.run(
    'staff-owner',
    'Meera Nair',
    'meera@petalandstem.in',
    'Owner',
    hashPassword(process.env.ADMIN_DEFAULT_OWNER_PASSWORD || 'ChangeMeOwner2026!'),
    nowIso
  );
  insertStaff.run(
    'staff-manager',
    'Kavitha Rao',
    'manager@petalandstem.in',
    'Manager',
    hashPassword(process.env.ADMIN_DEFAULT_MANAGER_PASSWORD || 'ChangeMeManager2026!'),
    nowIso
  );
  insertStaff.run(
    'staff-florist',
    'Arjun Kumar',
    'staff@petalandstem.in',
    'Staff',
    hashPassword(process.env.ADMIN_DEFAULT_STAFF_PASSWORD || 'ChangeMeStaff2026!'),
    nowIso
  );

  // Demo orders so Track Order & Admin Overview work immediately
  db.prepare(
    `insert into orders (id, order_number, customer_name, customer_email, customer_phone, fulfillment_type, address_line, pincode,
      delivery_date, slot_id, gift_message, hide_price_on_receipt, special_instructions, discount_code,
      subtotal_inr, discount_inr, delivery_charge_inr, total_inr, status, payment_status, payment_provider,
      razorpay_order_id, razorpay_payment_id, idempotency_key, created_at, updated_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'ord-demo-1',
    'PS-2026-841209',
    'Aarav Sharma',
    'aarav@example.com',
    '9845012345',
    'delivery',
    '42, 12th Main Road, HAL 2nd Stage, Indiranagar',
    '560038',
    todayIst,
    'slot-afternoon',
    'Happy Anniversary! May our home always smell like fresh peonies.',
    1,
    'Ring bell once; leave with security if unavailable.',
    'BLOOM10',
    2499,
    250,
    49,
    2298,
    'Preparing',
    'paid',
    'sandbox',
    'order_sandbox_demo1',
    'pay_sandbox_demo1',
    'demo-key-1',
    nowIso,
    nowIso
  );

  db.prepare(
    `insert into order_items (id, order_id, product_id, product_name, size_label, unit_price_inr, quantity, gift_note)
     values (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run('oi-demo-1', 'ord-demo-1', 'prod-01', 'Blush Peony Cloud', 'Medium', 2499, 1, '');

  db.prepare(
    `insert into orders (id, order_number, customer_name, customer_email, customer_phone, fulfillment_type, address_line, pincode,
      delivery_date, slot_id, gift_message, hide_price_on_receipt, special_instructions, discount_code,
      subtotal_inr, discount_inr, delivery_charge_inr, total_inr, status, payment_status, payment_provider,
      razorpay_order_id, razorpay_payment_id, idempotency_key, created_at, updated_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'ord-demo-2',
    'PS-2026-841210',
    'Nandini Krishnan',
    'nandini@example.com',
    '9900112233',
    'pickup',
    'Shop Pickup — Petal & Stem Studio',
    null,
    tomorrowIst,
    'slot-morning',
    'Wishing you a luminous birthday!',
    0,
    '',
    null,
    1799,
    0,
    0,
    1799,
    'Order Received',
    'paid',
    'sandbox',
    'order_sandbox_demo2',
    'pay_sandbox_demo2',
    'demo-key-2',
    nowIso,
    nowIso
  );

  db.prepare(
    `insert into order_items (id, order_id, product_id, product_name, size_label, unit_price_inr, quantity, gift_note)
     values (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run('oi-demo-2', 'ord-demo-2', 'prod-02', 'Crimson Velvet Rose Bouquet', 'Medium', 1799, 1, '');

  // Demo subscription & enquiry
  db.prepare(
    `insert into subscriptions (id, plan_name, frequency, space_type, price_inr, flower_preferences, start_date, next_delivery_date,
      customer_name, customer_email, customer_phone, address_line, pincode, status, skip_next, razorpay_subscription_id, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
  ).run(
    'sub-demo-1',
    'Studio Desk Weekly Bloom',
    'weekly',
    'office',
    1399,
    'White lilies, eucalyptus, and pastel carnations — fragrance-light',
    todayIst,
    addDaysIst(todayIst, 7),
    'Indiranagar Design Studio',
    'studio@example.com',
    '9845098450',
    '100 Feet Road, Indiranagar',
    '560038',
    'active',
    'sub_sandbox_demo1',
    nowIso
  );

  db.prepare(
    `insert into custom_enquiries (id, enquiry_type, name, email, phone, occasion, preferred_flowers, color_palette,
      budget_range, required_date, instructions, reference_photos_json, status, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'enq-demo-1',
    'Wedding Decoration',
    'Siddharth & Meenakshi',
    'siddharth@example.com',
    '9886011223',
    'Morning Courtyard Muhurtham',
    'Red roses, mogra jasmine, blush peonies',
    'Deep Crimson, Ivory & Sage Green',
    '₹35,000 – ₹60,000',
    addDaysIst(todayIst, 24),
    'Mandap pillar garlands + 2 lotus urlis at entrance.',
    '[]',
    'New',
    nowIso
  );
}

function hydrateProducts(db: DatabaseSync, rows: Record<string, unknown>[]): Product[] {
  if (rows.length === 0) return [];
  const catRows = db.prepare('select id, name, slug from categories').all() as { id: string; name: string; slug: string }[];
  const catMap = new Map(catRows.map((c) => [c.id, { ...c }]));
  const varRows = db.prepare('select * from product_variants order by sort_order asc').all() as Record<string, unknown>[];
  const varMap = new Map<string, ProductVariant[]>();
  for (const raw of varRows) {
    const v: ProductVariant = {
      id: String(raw.id),
      product_id: String(raw.product_id),
      size_label: String(raw.size_label),
      price_inr: Number(raw.price_inr),
      stem_count: raw.stem_count !== null && raw.stem_count !== undefined ? Number(raw.stem_count) : null,
      sort_order: Number(raw.sort_order),
    };
    const arr = varMap.get(v.product_id) ?? [];
    arr.push(v);
    varMap.set(v.product_id, arr);
  }

  return rows.map((r) => {
    const cat = catMap.get(String(r.category_id));
    return {
      id: String(r.id),
      category_id: String(r.category_id),
      category_name: cat?.name,
      category_slug: cat?.slug,
      name: String(r.name),
      slug: String(r.slug),
      description: String(r.description),
      flower_type: String(r.flower_type),
      occasions: JSON.parse(String(r.occasions_json || '[]')),
      images: JSON.parse(String(r.images_json || '[]')),
      has_placeholder_image: Boolean(r.has_placeholder_image),
      placeholder_label: r.placeholder_label ? String(r.placeholder_label) : null,
      stock_count: Number(r.stock_count),
      is_available: Boolean(r.is_available),
      is_bestseller: Boolean(r.is_bestseller),
      is_seasonal: Boolean(r.is_seasonal),
      is_demo: Boolean(r.is_demo),
      popularity_score: Number(r.popularity_score),
      created_at: String(r.created_at),
      variants: varMap.get(String(r.id)) ?? [],
    };
  });
}

export const sqliteDb = {
  listCategories(): Category[] {
    const db = openSqlite();
    const rows = db.prepare('select * from categories order by sort_order asc').all() as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      slug: String(r.slug),
      description: String(r.description),
      sort_order: Number(r.sort_order),
    }));
  },

  listProducts(): Product[] {
    const db = openSqlite();
    const rows = db.prepare('select * from products order by popularity_score desc, created_at desc').all() as Record<string, unknown>[];
    return hydrateProducts(db, rows);
  },

  getProductBySlug(slug: string): Product | null {
    const db = openSqlite();
    const row = db.prepare('select * from products where slug = ?').get(slug) as Record<string, unknown> | undefined;
    if (!row) return null;
    return hydrateProducts(db, [row])[0] ?? null;
  },

  getProductById(id: string): Product | null {
    const db = openSqlite();
    const row = db.prepare('select * from products where id = ?').get(id) as Record<string, unknown> | undefined;
    if (!row) return null;
    return hydrateProducts(db, [row])[0] ?? null;
  },

  upsertProduct(input: {
    id?: string;
    category_id: string;
    name: string;
    slug: string;
    description: string;
    flower_type: string;
    occasions: string[];
    images: ProductImage[];
    has_placeholder_image: boolean;
    placeholder_label: string | null;
    stock_count: number;
    is_available: boolean;
    is_bestseller: boolean;
    is_seasonal: boolean;
    is_demo: boolean;
    variants: { size_label: string; price_inr: number; stem_count: number | null }[];
  }): Product {
    const db = openSqlite();
    const id = input.id || `prod-${crypto.randomBytes(4).toString('hex')}`;
    const existing = db.prepare('select id from products where id = ?').get(id);
    const nowIso = new Date().toISOString();

    db.exec('BEGIN IMMEDIATE');
    try {
      if (existing) {
        db.prepare(
          `update products set category_id=?, name=?, slug=?, description=?, flower_type=?, occasions_json=?, images_json=?,
           has_placeholder_image=?, placeholder_label=?, stock_count=?, is_available=?, is_bestseller=?, is_seasonal=?, is_demo=?
           where id=?`
        ).run(
          input.category_id,
          input.name,
          input.slug,
          input.description,
          input.flower_type,
          JSON.stringify(input.occasions),
          JSON.stringify(input.images),
          input.has_placeholder_image ? 1 : 0,
          input.placeholder_label,
          input.stock_count,
          input.is_available ? 1 : 0,
          input.is_bestseller ? 1 : 0,
          input.is_seasonal ? 1 : 0,
          input.is_demo ? 1 : 0,
          id
        );
        db.prepare('delete from product_variants where product_id = ?').run(id);
      } else {
        db.prepare(
          `insert into products (id, category_id, name, slug, description, flower_type, occasions_json, images_json,
           has_placeholder_image, placeholder_label, stock_count, is_available, is_bestseller, is_seasonal, is_demo, popularity_score, created_at)
           values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 75, ?)`
        ).run(
          id,
          input.category_id,
          input.name,
          input.slug,
          input.description,
          input.flower_type,
          JSON.stringify(input.occasions),
          JSON.stringify(input.images),
          input.has_placeholder_image ? 1 : 0,
          input.placeholder_label,
          input.stock_count,
          input.is_available ? 1 : 0,
          input.is_bestseller ? 1 : 0,
          input.is_seasonal ? 1 : 0,
          input.is_demo ? 1 : 0,
          nowIso
        );
      }

      const insVar = db.prepare(
        'insert into product_variants (id, product_id, size_label, price_inr, stem_count, sort_order) values (?, ?, ?, ?, ?, ?)'
      );
      input.variants.forEach((v, idx) => {
        insVar.run(`${id}-var-${idx + 1}`, id, v.size_label, v.price_inr, v.stem_count, idx + 1);
      });
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
    return this.getProductById(id)!;
  },

  toggleProductAvailability(id: string, isAvailable: boolean): void {
    const db = openSqlite();
    db.prepare('update products set is_available = ? where id = ?').run(isAvailable ? 1 : 0, id);
  },

  deleteProduct(id: string): void {
    const db = openSqlite();
    db.prepare('delete from products where id = ?').run(id);
  },

  listPincodes(): PincodeRule[] {
    const db = openSqlite();
    const rows = db.prepare('select * from pincodes order by code asc').all() as Record<string, unknown>[];
    return rows.map((r) => ({
      code: String(r.code),
      area_name: String(r.area_name),
      serviceable: Boolean(r.serviceable),
      delivery_charge_inr: Number(r.delivery_charge_inr),
      same_day_eligible: Boolean(r.same_day_eligible),
    }));
  },

  getPincode(code: string): PincodeRule | null {
    const db = openSqlite();
    const r = db.prepare('select * from pincodes where code = ?').get(code) as Record<string, unknown> | undefined;
    if (!r) return null;
    return {
      code: String(r.code),
      area_name: String(r.area_name),
      serviceable: Boolean(r.serviceable),
      delivery_charge_inr: Number(r.delivery_charge_inr),
      same_day_eligible: Boolean(r.same_day_eligible),
    };
  },

  upsertPincode(rule: PincodeRule): void {
    const db = openSqlite();
    db.prepare(
      `insert into pincodes (code, area_name, serviceable, delivery_charge_inr, same_day_eligible)
       values (?, ?, ?, ?, ?)
       on conflict(code) do update set area_name=excluded.area_name, serviceable=excluded.serviceable,
       delivery_charge_inr=excluded.delivery_charge_inr, same_day_eligible=excluded.same_day_eligible`
    ).run(rule.code, rule.area_name, rule.serviceable ? 1 : 0, rule.delivery_charge_inr, rule.same_day_eligible ? 1 : 0);
  },

  deletePincode(code: string): void {
    const db = openSqlite();
    db.prepare('delete from pincodes where code = ?').run(code);
  },

  listSlots(): DeliverySlot[] {
    const db = openSqlite();
    const rows = db.prepare('select * from delivery_slots order by sort_order asc').all() as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      label: String(r.label),
      start_hour_ist: Number(r.start_hour_ist),
      end_hour_ist: Number(r.end_hour_ist),
      max_capacity: Number(r.max_capacity),
      active: Boolean(r.active),
      sort_order: Number(r.sort_order),
    }));
  },

  updateSlot(slot: Pick<DeliverySlot, 'id' | 'max_capacity' | 'active'>): void {
    const db = openSqlite();
    db.prepare('update delivery_slots set max_capacity = ?, active = ? where id = ?').run(
      slot.max_capacity,
      slot.active ? 1 : 0,
      slot.id
    );
  },

  listHolidays(): ShopHoliday[] {
    const db = openSqlite();
    const rows = db.prepare('select * from shop_holidays order by date_iso asc').all() as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      date_iso: String(r.date_iso),
      reason: String(r.reason),
      is_closed: Boolean(r.is_closed),
      daily_order_cap_override: r.daily_order_cap_override !== null ? Number(r.daily_order_cap_override) : null,
    }));
  },

  upsertHoliday(input: { date_iso: string; reason: string; is_closed: boolean; daily_order_cap_override?: number | null }): void {
    const db = openSqlite();
    const id = `hol-${crypto.randomBytes(4).toString('hex')}`;
    db.prepare(
      `insert into shop_holidays (id, date_iso, reason, is_closed, daily_order_cap_override)
       values (?, ?, ?, ?, ?)
       on conflict(date_iso) do update set reason=excluded.reason, is_closed=excluded.is_closed,
       daily_order_cap_override=excluded.daily_order_cap_override`
    ).run(id, input.date_iso, input.reason, input.is_closed ? 1 : 0, input.daily_order_cap_override ?? null);
  },

  deleteHoliday(id: string): void {
    const db = openSqlite();
    db.prepare('delete from shop_holidays where id = ?').run(id);
  },

  getSlotAndDailyUsage(): { slotUsage: Record<string, number>; dailyUsage: Record<string, number> } {
    const db = openSqlite();
    const slotRows = db
      .prepare(
        `select delivery_date, slot_id, count(*) as cnt from orders
         where status != 'Cancelled' and payment_status != 'failed'
         group by delivery_date, slot_id`
      )
      .all() as { delivery_date: string; slot_id: string; cnt: number }[];
    const slotUsage: Record<string, number> = {};
    const dailyUsage: Record<string, number> = {};
    for (const r of slotRows) {
      slotUsage[`${r.delivery_date}::${r.slot_id}`] = Number(r.cnt);
      dailyUsage[r.delivery_date] = (dailyUsage[r.delivery_date] ?? 0) + Number(r.cnt);
    }
    return { slotUsage, dailyUsage };
  },

  listDiscountCodes(): DiscountCode[] {
    const db = openSqlite();
    const rows = db.prepare('select * from discount_codes order by code asc').all() as Record<string, unknown>[];
    return rows.map((r) => ({
      code: String(r.code),
      discount_type: String(r.discount_type) as 'percent' | 'flat',
      value: Number(r.value),
      min_order_inr: Number(r.min_order_inr),
      max_uses: Number(r.max_uses),
      used_count: Number(r.used_count),
      expires_at: r.expires_at ? String(r.expires_at) : null,
      active: Boolean(r.active),
      description: String(r.description),
    }));
  },

  getDiscountCode(code: string): DiscountCode | null {
    const db = openSqlite();
    const r = db.prepare('select * from discount_codes where upper(code) = upper(?)').get(code.trim()) as
      | Record<string, unknown>
      | undefined;
    if (!r) return null;
    return {
      code: String(r.code),
      discount_type: String(r.discount_type) as 'percent' | 'flat',
      value: Number(r.value),
      min_order_inr: Number(r.min_order_inr),
      max_uses: Number(r.max_uses),
      used_count: Number(r.used_count),
      expires_at: r.expires_at ? String(r.expires_at) : null,
      active: Boolean(r.active),
      description: String(r.description),
    };
  },

  upsertDiscountCode(d: Omit<DiscountCode, 'used_count'>): void {
    const db = openSqlite();
    db.prepare(
      `insert into discount_codes (code, discount_type, value, min_order_inr, max_uses, used_count, expires_at, active, description)
       values (?, ?, ?, ?, ?, 0, ?, ?, ?)
       on conflict(code) do update set discount_type=excluded.discount_type, value=excluded.value,
       min_order_inr=excluded.min_order_inr, max_uses=excluded.max_uses, expires_at=excluded.expires_at,
       active=excluded.active, description=excluded.description`
    ).run(
      d.code.toUpperCase(),
      d.discount_type,
      d.value,
      d.min_order_inr,
      d.max_uses,
      d.expires_at,
      d.active ? 1 : 0,
      d.description
    );
  },

  deleteDiscountCode(code: string): void {
    const db = openSqlite();
    db.prepare('delete from discount_codes where code = ?').run(code);
  },

  getSiteSettings(): SiteSettings {
    const db = openSqlite();
    const rows = db.prepare('select key, value_json from site_settings').all() as { key: string; value_json: string }[];
    const map = new Map(rows.map((r) => [r.key, JSON.parse(r.value_json)]));
    return {
      daily_order_cap: Number(map.get('daily_order_cap') ?? 60),
      promo_banner: map.get('promo_banner') ?? {
        enabled: true,
        text: 'Same-day delivery on orders before 2:00 PM IST',
        code: 'BLOOM10',
        href: '/shop',
      },
    };
  },

  updateSiteSetting(key: string, value: unknown): void {
    const db = openSqlite();
    db.prepare(
      `insert into site_settings (key, value_json, updated_at) values (?, ?, ?)
       on conflict(key) do update set value_json=excluded.value_json, updated_at=excluded.updated_at`
    ).run(key, JSON.stringify(value), new Date().toISOString());
  },

  getOrderByIdempotencyKey(key: string): Order | null {
    const db = openSqlite();
    const r = db.prepare('select * from orders where idempotency_key = ?').get(key) as Record<string, unknown> | undefined;
    if (!r) return null;
    return this.hydrateOrder(db, r);
  },

  getOrderByNumber(orderNumber: string): Order | null {
    const db = openSqlite();
    const r = db.prepare('select * from orders where upper(order_number) = upper(?)').get(orderNumber.trim()) as
      | Record<string, unknown>
      | undefined;
    if (!r) return null;
    return this.hydrateOrder(db, r);
  },

  getOrderByRazorpayOrderId(rpOrderId: string): Order | null {
    const db = openSqlite();
    const r = db.prepare('select * from orders where razorpay_order_id = ?').get(rpOrderId) as
      | Record<string, unknown>
      | undefined;
    if (!r) return null;
    return this.hydrateOrder(db, r);
  },

  hydrateOrder(db: DatabaseSync, r: Record<string, unknown>): Order {
    const slot = db.prepare('select label from delivery_slots where id = ?').get(String(r.slot_id)) as
      | { label: string }
      | undefined;
    const rawItems = db
      .prepare('select * from order_items where order_id = ?')
      .all(String(r.id)) as Record<string, unknown>[];
    const items: OrderItem[] = rawItems.map((it) => ({
      id: String(it.id),
      order_id: String(it.order_id),
      product_id: String(it.product_id),
      product_name: String(it.product_name),
      size_label: String(it.size_label),
      unit_price_inr: Number(it.unit_price_inr),
      quantity: Number(it.quantity),
      gift_note: String(it.gift_note ?? ''),
    }));

    return {
      id: String(r.id),
      order_number: String(r.order_number),
      customer_name: String(r.customer_name),
      customer_email: String(r.customer_email),
      customer_phone: String(r.customer_phone),
      fulfillment_type: String(r.fulfillment_type) as 'delivery' | 'pickup',
      address_line: String(r.address_line),
      pincode: r.pincode ? String(r.pincode) : null,
      delivery_date: String(r.delivery_date),
      slot_id: String(r.slot_id),
      slot_label: slot?.label ?? String(r.slot_id),
      gift_message: String(r.gift_message),
      hide_price_on_receipt: Boolean(r.hide_price_on_receipt),
      special_instructions: String(r.special_instructions),
      discount_code: r.discount_code ? String(r.discount_code) : null,
      subtotal_inr: Number(r.subtotal_inr),
      discount_inr: Number(r.discount_inr),
      delivery_charge_inr: Number(r.delivery_charge_inr),
      total_inr: Number(r.total_inr),
      status: String(r.status) as OrderStatus,
      payment_status: String(r.payment_status) as PaymentStatus,
      payment_provider: String(r.payment_provider),
      razorpay_order_id: r.razorpay_order_id ? String(r.razorpay_order_id) : null,
      razorpay_payment_id: r.razorpay_payment_id ? String(r.razorpay_payment_id) : null,
      idempotency_key: r.idempotency_key ? String(r.idempotency_key) : null,
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
      items,
    };
  },

  createOrderAtomic(params: {
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    fulfillmentType: 'delivery' | 'pickup';
    addressLine: string;
    pincode: string | null;
    deliveryDate: string;
    slotId: string;
    giftMessage: string;
    hidePriceOnReceipt: boolean;
    specialInstructions: string;
    discountCode: string | null;
    subtotalInr: number;
    discountInr: number;
    deliveryChargeInr: number;
    totalInr: number;
    paymentProvider: string;
    razorpayOrderId: string;
    idempotencyKey: string;
    dailyCap: number;
    items: { product_id: string; product_name: string; size_label: string; unit_price_inr: number; quantity: number; gift_note: string }[];
  }): Order {
    const db = openSqlite();
    const orderId = `ord-${crypto.randomBytes(6).toString('hex')}`;
    const nowIso = new Date().toISOString();

    db.exec('BEGIN IMMEDIATE');
    try {
      // Check idempotency inside lock
      const dup = db.prepare('select * from orders where idempotency_key = ?').get(params.idempotencyKey) as
        | Record<string, unknown>
        | undefined;
      if (dup) {
        db.exec('COMMIT');
        return this.hydrateOrder(db, dup);
      }

      // Check slot capacity & daily cap atomically
      const slot = db.prepare('select max_capacity, active from delivery_slots where id = ?').get(params.slotId) as
        | { max_capacity: number; active: number }
        | undefined;
      if (!slot || !slot.active) {
        throw new Error('Selected delivery slot is unavailable.');
      }

      const slotUsedRow = db
        .prepare(
          `select count(*) as cnt from orders where delivery_date = ? and slot_id = ?
           and status != 'Cancelled' and payment_status != 'failed'`
        )
        .get(params.deliveryDate, params.slotId) as { cnt: number };
      if (slotUsedRow.cnt >= slot.max_capacity) {
        throw new Error('Selected delivery time slot just filled up. Please choose another slot.');
      }

      const dailyUsedRow = db
        .prepare(
          `select count(*) as cnt from orders where delivery_date = ?
           and status != 'Cancelled' and payment_status != 'failed'`
        )
        .get(params.deliveryDate) as { cnt: number };
      if (dailyUsedRow.cnt >= params.dailyCap) {
        throw new Error('Daily order capacity reached for the chosen date.');
      }

      // Decrement stock atomically
      for (const item of params.items) {
        const prod = db.prepare('select stock_count, is_available, name from products where id = ?').get(item.product_id) as
          | { stock_count: number; is_available: number; name: string }
          | undefined;
        if (!prod || !prod.is_available || prod.stock_count < item.quantity) {
          throw new Error(`Insufficient stock for "${item.product_name}".`);
        }
        const nextStock = prod.stock_count - item.quantity;
        db.prepare('update products set stock_count = ?, is_available = ? where id = ?').run(
          nextStock,
          nextStock <= 0 ? 0 : 1,
          item.product_id
        );
      }

      if (params.discountCode) {
        db.prepare('update discount_codes set used_count = used_count + 1 where code = ?').run(params.discountCode);
      }

      db.prepare(
        `insert into orders (id, order_number, customer_name, customer_email, customer_phone, fulfillment_type, address_line, pincode,
          delivery_date, slot_id, gift_message, hide_price_on_receipt, special_instructions, discount_code,
          subtotal_inr, discount_inr, delivery_charge_inr, total_inr, status, payment_status, payment_provider,
          razorpay_order_id, razorpay_payment_id, idempotency_key, created_at, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Order Received', 'pending', ?, ?, null, ?, ?, ?)`
      ).run(
        orderId,
        params.orderNumber,
        params.customerName,
        params.customerEmail,
        params.customerPhone,
        params.fulfillmentType,
        params.addressLine,
        params.pincode,
        params.deliveryDate,
        params.slotId,
        params.giftMessage,
        params.hidePriceOnReceipt ? 1 : 0,
        params.specialInstructions,
        params.discountCode,
        params.subtotalInr,
        params.discountInr,
        params.deliveryChargeInr,
        params.totalInr,
        params.paymentProvider,
        params.razorpayOrderId,
        params.idempotencyKey,
        nowIso,
        nowIso
      );

      const insItem = db.prepare(
        'insert into order_items (id, order_id, product_id, product_name, size_label, unit_price_inr, quantity, gift_note) values (?, ?, ?, ?, ?, ?, ?, ?)'
      );
      params.items.forEach((it, idx) => {
        insItem.run(
          `${orderId}-it-${idx + 1}`,
          orderId,
          it.product_id,
          it.product_name,
          it.size_label,
          it.unit_price_inr,
          it.quantity,
          it.gift_note
        );
      });

      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }

    return this.getOrderByNumber(params.orderNumber)!;
  },

  markOrderPaid(orderNumber: string, paymentId: string): Order {
    const db = openSqlite();
    const nowIso = new Date().toISOString();
    db.prepare(
      `update orders set payment_status = 'paid', razorpay_payment_id = ?, updated_at = ?
       where order_number = ?`
    ).run(paymentId, nowIso, orderNumber);
    return this.getOrderByNumber(orderNumber)!;
  },

  markOrderPaymentFailed(orderNumber: string): Order {
    const db = openSqlite();
    const nowIso = new Date().toISOString();
    const ord = this.getOrderByNumber(orderNumber);
    if (!ord) throw new Error('Order not found');
    if (ord.payment_status === 'paid') return ord;

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(`update orders set payment_status = 'failed', updated_at = ? where order_number = ?`).run(
        nowIso,
        orderNumber
      );
      // Restore reserved stock
      for (const item of ord.items ?? []) {
        db.prepare('update products set stock_count = stock_count + ?, is_available = 1 where id = ?').run(
          item.quantity,
          item.product_id
        );
      }
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
    return this.getOrderByNumber(orderNumber)!;
  },

  listOrders(): Order[] {
    const db = openSqlite();
    const rows = db.prepare('select * from orders order by created_at desc').all() as Record<string, unknown>[];
    return rows.map((r) => this.hydrateOrder(db, r));
  },

  updateOrderStatus(orderNumber: string, status: OrderStatus): Order {
    const db = openSqlite();
    const nowIso = new Date().toISOString();
    const prev = this.getOrderByNumber(orderNumber);
    if (!prev) throw new Error('Order not found');

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare('update orders set status = ?, updated_at = ? where order_number = ?').run(status, nowIso, orderNumber);
      if (status === 'Cancelled' && prev.status !== 'Cancelled' && prev.payment_status !== 'failed') {
        for (const item of prev.items ?? []) {
          db.prepare('update products set stock_count = stock_count + ?, is_available = 1 where id = ?').run(
            item.quantity,
            item.product_id
          );
        }
      }
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
    return this.getOrderByNumber(orderNumber)!;
  },

  listCustomEnquiries(): CustomEnquiry[] {
    const db = openSqlite();
    const rows = db.prepare('select * from custom_enquiries order by created_at desc').all() as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      enquiry_type: String(r.enquiry_type),
      name: String(r.name),
      email: String(r.email),
      phone: String(r.phone),
      occasion: String(r.occasion),
      preferred_flowers: String(r.preferred_flowers),
      color_palette: String(r.color_palette),
      budget_range: String(r.budget_range),
      required_date: String(r.required_date),
      instructions: String(r.instructions),
      reference_photos: JSON.parse(String(r.reference_photos_json || '[]')),
      status: String(r.status) as CustomEnquiry['status'],
      created_at: String(r.created_at),
    }));
  },

  createCustomEnquiry(input: Omit<CustomEnquiry, 'id' | 'status' | 'created_at'>): CustomEnquiry {
    const db = openSqlite();
    const id = `ENQ-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const nowIso = new Date().toISOString();
    db.prepare(
      `insert into custom_enquiries (id, enquiry_type, name, email, phone, occasion, preferred_flowers, color_palette,
       budget_range, required_date, instructions, reference_photos_json, status, created_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', ?)`
    ).run(
      id,
      input.enquiry_type,
      input.name,
      input.email,
      input.phone,
      input.occasion,
      input.preferred_flowers,
      input.color_palette,
      input.budget_range,
      input.required_date,
      input.instructions,
      JSON.stringify(input.reference_photos),
      nowIso
    );
    return { ...input, id, status: 'New', created_at: nowIso };
  },

  updateCustomEnquiryStatus(id: string, status: CustomEnquiry['status']): void {
    const db = openSqlite();
    db.prepare('update custom_enquiries set status = ? where id = ?').run(status, id);
  },

  listSubscriptions(customerEmail?: string): SubscriptionRecord[] {
    const db = openSqlite();
    const rows = customerEmail
      ? (db.prepare('select * from subscriptions where lower(customer_email) = lower(?) order by created_at desc').all(customerEmail) as Record<
          string,
          unknown
        >[])
      : (db.prepare('select * from subscriptions order by created_at desc').all() as Record<string, unknown>[]);
    return rows.map((r) => ({
      id: String(r.id),
      plan_name: String(r.plan_name),
      frequency: String(r.frequency) as 'weekly' | 'monthly',
      space_type: String(r.space_type) as 'home' | 'office',
      price_inr: Number(r.price_inr),
      flower_preferences: String(r.flower_preferences),
      start_date: String(r.start_date),
      next_delivery_date: String(r.next_delivery_date),
      customer_name: String(r.customer_name),
      customer_email: String(r.customer_email),
      customer_phone: String(r.customer_phone),
      address_line: String(r.address_line),
      pincode: String(r.pincode),
      status: String(r.status) as SubscriptionRecord['status'],
      skip_next: Boolean(r.skip_next),
      razorpay_subscription_id: r.razorpay_subscription_id ? String(r.razorpay_subscription_id) : null,
      created_at: String(r.created_at),
    }));
  },

  createSubscription(input: Omit<SubscriptionRecord, 'id' | 'status' | 'skip_next' | 'created_at'>): SubscriptionRecord {
    const db = openSqlite();
    const id = `SUB-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const nowIso = new Date().toISOString();
    db.prepare(
      `insert into subscriptions (id, plan_name, frequency, space_type, price_inr, flower_preferences, start_date, next_delivery_date,
       customer_name, customer_email, customer_phone, address_line, pincode, status, skip_next, razorpay_subscription_id, created_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 0, ?, ?)`
    ).run(
      id,
      input.plan_name,
      input.frequency,
      input.space_type,
      input.price_inr,
      input.flower_preferences,
      input.start_date,
      input.next_delivery_date,
      input.customer_name,
      input.customer_email,
      input.customer_phone,
      input.address_line,
      input.pincode,
      input.razorpay_subscription_id,
      nowIso
    );
    return { ...input, id, status: 'active', skip_next: false, created_at: nowIso };
  },

  updateSubscriptionAction(id: string, action: 'pause' | 'resume' | 'skip' | 'cancel'): SubscriptionRecord | null {
    const db = openSqlite();
    const existing = db.prepare('select * from subscriptions where id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) return null;

    if (action === 'pause') {
      db.prepare("update subscriptions set status = 'paused' where id = ?").run(id);
    } else if (action === 'resume') {
      db.prepare("update subscriptions set status = 'active' where id = ?").run(id);
    } else if (action === 'cancel') {
      db.prepare("update subscriptions set status = 'cancelled' where id = ?").run(id);
    } else if (action === 'skip') {
      const days = existing.frequency === 'weekly' ? 7 : 30;
      const bumped = addDaysIst(String(existing.next_delivery_date), days);
      db.prepare('update subscriptions set next_delivery_date = ?, skip_next = 1 where id = ?').run(bumped, id);
    }
    return this.listSubscriptions().find((s) => s.id === id) ?? null;
  },

  listReviews(productId?: string): Review[] {
    const db = openSqlite();
    const rows = productId
      ? (db.prepare('select * from reviews where product_id = ? and approved = 1 order by created_at desc').all(productId) as Record<
          string,
          unknown
        >[])
      : (db.prepare('select * from reviews where approved = 1 order by created_at desc').all() as Record<string, unknown>[]);
    return rows.map((r) => ({
      id: String(r.id),
      product_id: r.product_id ? String(r.product_id) : null,
      author_name: String(r.author_name),
      occasion: String(r.occasion),
      rating: Number(r.rating),
      comment: String(r.comment),
      is_featured: Boolean(r.is_featured),
      approved: Boolean(r.approved),
      created_at: String(r.created_at),
    }));
  },

  addReview(input: { product_id: string | null; author_name: string; occasion: string; rating: number; comment: string }): Review {
    const db = openSqlite();
    const id = `rev-${crypto.randomBytes(4).toString('hex')}`;
    const nowIso = new Date().toISOString();
    db.prepare(
      'insert into reviews (id, product_id, author_name, occasion, rating, comment, is_featured, approved, created_at) values (?, ?, ?, ?, ?, ?, 0, 1, ?)'
    ).run(id, input.product_id, input.author_name, input.occasion, input.rating, input.comment, nowIso);
    return { ...input, id, is_featured: false, approved: true, created_at: nowIso };
  },

  subscribeNewsletter(email: string): { alreadySubscribed: boolean } {
    const db = openSqlite();
    const existing = db.prepare('select id from newsletter_subscribers where lower(email) = lower(?)').get(email.trim());
    if (existing) return { alreadySubscribed: true };
    db.prepare('insert into newsletter_subscribers (id, email, subscribed_at) values (?, ?, ?)').run(
      `nl-${crypto.randomBytes(4).toString('hex')}`,
      email.trim().toLowerCase(),
      new Date().toISOString()
    );
    return { alreadySubscribed: false };
  },

  listCustomersSummary(): { email: string; name: string; phone: string; order_count: number; total_spent_inr: number; last_order_at: string }[] {
    const db = openSqlite();
    const rows = db
      .prepare(
        `select lower(customer_email) as email, max(customer_name) as name, max(customer_phone) as phone,
         count(*) as order_count, sum(case when payment_status = 'paid' then total_inr else 0 end) as total_spent_inr,
         max(created_at) as last_order_at
         from orders group by lower(customer_email) order by last_order_at desc`
      )
      .all() as Record<string, unknown>[];
    return rows.map((r) => ({
      email: String(r.email),
      name: String(r.name),
      phone: String(r.phone),
      order_count: Number(r.order_count),
      total_spent_inr: Number(r.total_spent_inr),
      last_order_at: String(r.last_order_at),
    }));
  },

  // Customer Auth & Wishlist
  createCustomerAccount(input: { name: string; email: string; phone: string; password: string }) {
    const db = openSqlite();
    const existing = db.prepare('select id from customer_accounts where lower(email) = lower(?)').get(input.email);
    if (existing) throw new Error('An account with this email already exists.');
    const id = `cust-${crypto.randomBytes(5).toString('hex')}`;
    const nowIso = new Date().toISOString();
    db.prepare('insert into customer_accounts (id, name, email, phone, password_hash, created_at) values (?, ?, ?, ?, ?, ?)').run(
      id,
      input.name,
      input.email.toLowerCase(),
      input.phone,
      hashPassword(input.password),
      nowIso
    );
    return { id, name: input.name, email: input.email.toLowerCase(), phone: input.phone };
  },

  findCustomerByEmail(email: string): { id: string; name: string; email: string; phone: string; password_hash: string } | null {
    const db = openSqlite();
    const r = db.prepare('select * from customer_accounts where lower(email) = lower(?)').get(email) as
      | { id: string; name: string; email: string; phone: string; password_hash: string }
      | undefined;
    return r ?? null;
  },

  listOrdersForCustomer(email: string): Order[] {
    const db = openSqlite();
    const rows = db.prepare('select * from orders where lower(customer_email) = lower(?) order by created_at desc').all(email) as Record<
      string,
      unknown
    >[];
    return rows.map((r) => this.hydrateOrder(db, r));
  },

  // Notification Logs
  addNotificationLog(rec: {
    id: string;
    order_number: string | null;
    recipient: string;
    channel: 'email' | 'whatsapp';
    template_name: string;
    payload_json: string;
    status: 'sent' | 'sandbox_logged' | 'failed';
    error_message: string | null;
  }): void {
    const db = openSqlite();
    db.prepare(
      `insert into notification_logs (id, order_number, recipient, channel, template_name, payload_json, status, error_message, created_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      rec.id,
      rec.order_number,
      rec.recipient,
      rec.channel,
      rec.template_name,
      rec.payload_json,
      rec.status,
      rec.error_message,
      new Date().toISOString()
    );
  },

  listNotificationLogs(limit = 60): NotificationLog[] {
    const db = openSqlite();
    const rows = db
      .prepare('select * from notification_logs order by created_at desc limit ?')
      .all(limit) as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      order_number: r.order_number ? String(r.order_number) : null,
      recipient: String(r.recipient),
      channel: String(r.channel) as 'email' | 'whatsapp',
      template_name: String(r.template_name),
      payload_json: String(r.payload_json),
      status: String(r.status) as NotificationLog['status'],
      error_message: r.error_message ? String(r.error_message) : null,
      created_at: String(r.created_at),
    }));
  },

  // Staff & Audit Logs
  findStaffByEmail(email: string): {
    id: string;
    name: string;
    email: string;
    role: StaffRole;
    password_hash: string;
    totp_enabled: boolean;
    totp_secret: string | null;
    active: boolean;
  } | null {
    const db = openSqlite();
    const r = db.prepare('select * from staff_profiles where lower(email) = lower(?)').get(email.trim()) as
      | Record<string, unknown>
      | undefined;
    if (!r) return null;
    return {
      id: String(r.id),
      name: String(r.name),
      email: String(r.email),
      role: String(r.role) as StaffRole,
      password_hash: String(r.password_hash),
      totp_enabled: Boolean(r.totp_enabled),
      totp_secret: r.totp_secret ? String(r.totp_secret) : null,
      active: Boolean(r.active),
    };
  },

  listStaffProfiles(): { id: string; name: string; email: string; role: StaffRole; totp_enabled: boolean; active: boolean; created_at: string }[] {
    const db = openSqlite();
    const rows = db.prepare('select id, name, email, role, totp_enabled, active, created_at from staff_profiles order by created_at asc').all() as Record<
      string,
      unknown
    >[];
    return rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      email: String(r.email),
      role: String(r.role) as StaffRole,
      totp_enabled: Boolean(r.totp_enabled),
      active: Boolean(r.active),
      created_at: String(r.created_at),
    }));
  },

  createStaffProfile(input: { name: string; email: string; role: StaffRole; password: string }) {
    const db = openSqlite();
    const id = `staff-${crypto.randomBytes(4).toString('hex')}`;
    const nowIso = new Date().toISOString();
    db.prepare(
      'insert into staff_profiles (id, name, email, role, password_hash, totp_enabled, totp_secret, active, created_at) values (?, ?, ?, ?, ?, 0, null, 1, ?)'
    ).run(id, input.name, input.email.toLowerCase(), input.role, hashPassword(input.password), nowIso);
    return { id, name: input.name, email: input.email.toLowerCase(), role: input.role };
  },

  updateStaff2FA(staffId: string, enabled: boolean, secret: string | null) {
    const db = openSqlite();
    db.prepare('update staff_profiles set totp_enabled = ?, totp_secret = ? where id = ?').run(
      enabled ? 1 : 0,
      secret,
      staffId
    );
  },

  toggleStaffActive(staffId: string, active: boolean) {
    const db = openSqlite();
    db.prepare('update staff_profiles set active = ? where id = ?').run(active ? 1 : 0, staffId);
  },

  addAuditLog(input: {
    staffId: string | null;
    staffEmail: string;
    staffRole: string;
    action: string;
    entityType: string;
    entityId: string;
    details: unknown;
  }): void {
    const db = openSqlite();
    db.prepare(
      'insert into audit_logs (id, staff_id, staff_email, staff_role, action, entity_type, entity_id, details_json, created_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      `aud-${crypto.randomBytes(4).toString('hex')}`,
      input.staffId,
      input.staffEmail,
      input.staffRole,
      input.action,
      input.entityType,
      input.entityId,
      JSON.stringify(input.details ?? {}),
      new Date().toISOString()
    );
  },

  listAuditLogs(limit = 60): AuditLog[] {
    const db = openSqlite();
    const rows = db.prepare('select * from audit_logs order by created_at desc limit ?').all(limit) as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      staff_id: r.staff_id ? String(r.staff_id) : null,
      staff_email: String(r.staff_email),
      staff_role: String(r.staff_role),
      action: String(r.action),
      entity_type: String(r.entity_type),
      entity_id: String(r.entity_id),
      details_json: String(r.details_json),
      created_at: String(r.created_at),
    }));
  },
};
