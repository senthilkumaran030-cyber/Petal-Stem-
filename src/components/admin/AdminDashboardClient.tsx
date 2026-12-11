'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bell,
  BookOpen,
  CalendarOff,
  Download,
  ExternalLink,
  LogOut,
  Package,
  Plus,
  Shield,
  ShoppingBag,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  AuditLog,
  Category,
  CustomEnquiry,
  DeliverySlot,
  DiscountCode,
  NotificationLog,
  Order,
  OrderStatus,
  PincodeRule,
  Product,
  ShopHoliday,
  SiteSettings,
  StaffRole,
  SubscriptionRecord,
} from '@/lib/types';

interface OverviewPayload {
  staff: { id: string; name: string; email: string; role: StaffRole };
  metrics: {
    totalOrders: number;
    todaysOrders: number;
    totalRevenueInr: number;
    pendingOrders: number;
    completedOrders: number;
    outOfStockItems: number;
  };
  dailySales: { date: string; orders: number; revenueInr: number }[];
  orders: Order[];
  products: Product[];
  categories: Category[];
  pincodes: PincodeRule[];
  slots: DeliverySlot[];
  holidays: ShopHoliday[];
  discounts: DiscountCode[];
  enquiries: CustomEnquiry[];
  subscriptions: SubscriptionRecord[];
  customers: { email: string; name: string; phone: string; order_count: number; total_spent_inr: number; last_order_at: string }[];
  notifications: NotificationLog[];
  auditLogs: AuditLog[];
  staffProfiles: { id: string; name: string; email: string; role: StaffRole; totp_enabled: boolean; active: boolean }[];
  settings: SiteSettings;
}

type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'schedule'
  | 'promos'
  | 'enquiries'
  | 'customers'
  | 'logs'
  | 'guide';

const ORDER_STATUSES: OrderStatus[] = ['Order Received', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled'];

export function AdminDashboardClient() {
  const router = useRouter();
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<AdminTab>('overview');
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  // Filters
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [prodSearch, setProdSearch] = useState('');

  // Product Form State
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [pName, setPName] = useState('');
  const [pSlug, setPSlug] = useState('');
  const [pCatId, setPCatId] = useState('');
  const [pFlower, setPFlower] = useState('Rose');
  const [pDesc, setPDesc] = useState('');
  const [pStock, setPStock] = useState(15);
  const [pPriceS, setPPriceS] = useState(999);
  const [pPriceM, setPPriceM] = useState(1499);
  const [pPriceL, setPPriceL] = useState(2199);
  const [pImageUrl, setPImageUrl] = useState('');
  const [pImageSlug, setPImageSlug] = useState('');

  // Schedule & Promo forms
  const [newHolDate, setNewHolDate] = useState('');
  const [newHolReason, setNewHolReason] = useState('');
  const [newPinCode, setNewPinCode] = useState('');
  const [newPinArea, setNewPinArea] = useState('');
  const [newPinCharge, setNewPinCharge] = useState(79);
  const [newPinSameDay, setNewPinSameDay] = useState(true);

  const [newDiscCode, setNewDiscCode] = useState('');
  const [newDiscType, setNewDiscType] = useState<'percent' | 'flat'>('percent');
  const [newDiscVal, setNewDiscVal] = useState(10);
  const [newDiscMin, setNewDiscMin] = useState(999);

  // 2FA setup state
  const [twoFaSecret, setTwoFaSecret] = useState<string | null>(null);
  const [twoFaCode, setTwoFaCode] = useState('');

  const loadData = useCallback(async () => {
    const res = await fetch('/api/admin/overview');
    if (res.status === 401) {
      router.push('/admin/login');
      return;
    }
    if (res.ok) {
      const payload = (await res.json()) as OverviewPayload;
      setData(payload);
    }
    setLoading(false);
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function notify(msg: string) {
    setBannerMsg(msg);
    setTimeout(() => setBannerMsg(null), 3500);
  }

  async function handleLogout() {
    await fetch('/api/admin/login', { method: 'DELETE' });
    router.push('/admin/login');
  }

  function openNewProductModal() {
    setEditingProduct({});
    setPName('');
    setPSlug('');
    setPCatId(data?.categories[0]?.id || 'cat-fresh-bouquets');
    setPFlower('Rose');
    setPDesc('');
    setPStock(20);
    setPPriceS(999);
    setPPriceM(1499);
    setPPriceL(2199);
    setPImageUrl('');
    setPImageSlug('');
  }

  function openEditProductModal(p: Product) {
    setEditingProduct(p);
    setPName(p.name);
    setPSlug(p.slug);
    setPCatId(p.category_id);
    setPFlower(p.flower_type);
    setPDesc(p.description);
    setPStock(p.stock_count);
    setPPriceS(p.variants[0]?.price_inr ?? 999);
    setPPriceM(p.variants[1]?.price_inr ?? p.variants[0]?.price_inr ?? 1499);
    setPPriceL(p.variants[2]?.price_inr ?? p.variants[0]?.price_inr ?? 2199);
    setPImageUrl(p.images[0]?.url || '');
    setPImageSlug(p.images[0]?.slug || '');
  }

  async function handleProductImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const form = new FormData();
    Array.from(files).forEach((f) => form.append('images', f));
    const res = await fetch('/api/admin/products', { method: 'POST', body: form });
    const json = await res.json();
    if (res.ok && json.urls?.[0]) {
      setPImageUrl(json.urls[0]);
      notify('Image uploaded cleanly.');
    } else {
      notify(json.error || 'Image upload failed');
    }
  }

  async function saveProduct(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: editingProduct?.id,
        category_id: pCatId,
        name: pName,
        slug: pSlug || pName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        description: pDesc,
        flower_type: pFlower,
        occasions: ['Birthday', 'Anniversary'],
        imageUrl: pImageUrl || null,
        imageSlug: pImageSlug || null,
        has_placeholder_image: !pImageUrl && !pImageSlug,
        placeholder_label: !pImageUrl && !pImageSlug ? `Photo Pending · ${pName}` : null,
        stock_count: pStock,
        is_available: pStock > 0,
        is_bestseller: Boolean(editingProduct?.is_bestseller),
        is_seasonal: Boolean(editingProduct?.is_seasonal),
        is_demo: false,
        variants: [
          { size_label: 'Small', price_inr: pPriceS, stem_count: 8 },
          { size_label: 'Medium', price_inr: pPriceM, stem_count: 14 },
          { size_label: 'Large', price_inr: pPriceL, stem_count: 22 },
        ],
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || 'Failed to save product');
      return;
    }
    setEditingProduct(null);
    await loadData();
    notify('Product saved and reflected on live storefront.');
  }

  async function toggleOutOfStock(p: Product) {
    await fetch('/api/admin/products', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: p.id, is_available: !p.is_available }),
    });
    await loadData();
    notify(`Updated availability for ${p.name}`);
  }

  async function deleteProduct(p: Product) {
    if (!window.confirm(`Delete "${p.name}" permanently? This action is audit-logged.`)) return;
    const res = await fetch(`/api/admin/products?id=${encodeURIComponent(p.id)}`, { method: 'DELETE' });
    const j = await res.json();
    if (!res.ok) {
      notify(j.error || 'Could not delete product');
      return;
    }
    await loadData();
    notify(`Deleted ${p.name}`);
  }

  async function updateOrderStatus(orderNumber: string, status: OrderStatus) {
    if (status === 'Cancelled' && !window.confirm(`Cancel order ${orderNumber} and restore stock?`)) return;
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderNumber, status }),
    });
    const j = await res.json();
    if (!res.ok) {
      notify(j.error || 'Failed to update order');
      return;
    }
    await loadData();
    notify(`Order ${orderNumber} updated to "${status}" (Email & WhatsApp triggered).`);
  }

  async function adminAction(type: string, payload: Record<string, unknown>, successMsg: string) {
    const res = await fetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, payload }),
    });
    const j = await res.json();
    if (!res.ok) {
      notify(j.error || 'Action failed');
      return;
    }
    await loadData();
    notify(successMsg);
  }

  if (loading || !data) {
    return <div className="p-16 text-center text-sm text-botanical">Loading studio admin...</div>;
  }

  const canManageAdminSettings = data.staff.role === 'Owner' || data.staff.role === 'Manager';
  const maxChartRev = Math.max(1000, ...data.dailySales.map((d) => d.revenueInr));

  const filteredOrders = data.orders.filter((o) => {
    const matchesStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
    const q = orderSearch.trim().toLowerCase();
    const matchesQ =
      !q ||
      o.order_number.toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q) ||
      o.customer_phone.includes(q);
    return matchesStatus && matchesQ;
  });

  const filteredProducts = data.products.filter((p) => {
    const q = prodSearch.trim().toLowerCase();
    return !q || p.name.toLowerCase().includes(q) || p.flower_type.toLowerCase().includes(q);
  });

  return (
    <div className="min-h-screen bg-cream pb-16">
      {/* Admin Header */}
      <header className="bg-white border-b border-beige-border sticky top-0 z-30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/brand/petal-stem-logo-transparent.webp" alt="Petal & Stem" className="h-10 w-auto" />
            <div>
              <p className="font-serif text-base font-semibold text-botanical">Studio Dashboard</p>
              <p className="text-[11px] text-botanical-charcoal/75">
                {data.staff.name} · <span className="font-semibold text-botanical">{data.staff.role}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              target="_blank"
              className="min-h-[38px] px-3.5 rounded-pill border border-beige-border bg-cream text-xs font-medium text-botanical inline-flex items-center gap-1.5"
            >
              View Live Site <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[38px] px-3.5 rounded-pill bg-blush text-botanical text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex gap-1.5 overflow-x-auto pb-2.5">
          {(
            [
              ['overview', 'Overview'],
              ['orders', `Orders (${data.orders.length})`],
              ['products', `Products (${data.products.length})`],
              ['schedule', 'Schedule & Pincodes'],
              ['promos', 'Promos & Banner'],
              ['enquiries', `Enquiries & Subs (${data.enquiries.length})`],
              ['customers', 'Customers'],
              ['logs', 'Notifications & Audit'],
              ['guide', 'Staff Guide'],
            ] as [AdminTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-4 py-2 rounded-pill text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === id ? 'bg-botanical text-white' : 'bg-cream text-botanical-charcoal hover:bg-blush/50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {bannerMsg && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 mt-4">
          <div className="rounded-2xl bg-sage-soft border border-sage px-4 py-2.5 text-sm font-medium text-botanical">
            {bannerMsg}
          </div>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 sm:px-6 mt-6 space-y-6">
        {/* TAB 1: OVERVIEW */}
        {tab === 'overview' && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                ['Total Orders', data.metrics.totalOrders],
                ["Today's Orders", data.metrics.todaysOrders],
                ['Paid Revenue', `₹${data.metrics.totalRevenueInr.toLocaleString('en-IN')}`],
                ['Pending', data.metrics.pendingOrders],
                ['Completed', data.metrics.completedOrders],
                ['Out of Stock', data.metrics.outOfStockItems],
              ].map(([label, val]) => (
                <div key={String(label)} className="rounded-card bg-white border border-beige-border p-4 shadow-soft">
                  <p className="text-xs text-botanical-charcoal/70">{label}</p>
                  <p className="mt-1 font-serif text-2xl font-semibold text-botanical">{val}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Daily Sales Chart */}
              <div className="lg:col-span-7 rounded-card bg-white border border-beige-border p-6 shadow-soft">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-serif text-xl text-botanical">Daily Sales Overview</h2>
                  {canManageAdminSettings && (
                    <a
                      href="/api/admin/orders/export"
                      className="px-4 py-2 rounded-pill bg-cream border border-beige-border text-xs font-semibold text-botanical inline-flex items-center gap-1.5 hover:bg-blush/50"
                    >
                      <Download className="w-3.5 h-3.5" /> Export Sales CSV
                    </a>
                  )}
                </div>

                <div className="flex items-end gap-3 h-48 pt-4">
                  {data.dailySales.map((d) => {
                    const pct = Math.max(8, Math.round((d.revenueInr / maxChartRev) * 100));
                    return (
                      <div key={d.date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                        <span className="text-[10px] font-medium text-botanical">
                          ₹{d.revenueInr.toLocaleString('en-IN')}
                        </span>
                        <div
                          className="w-full max-w-[44px] rounded-t-xl bg-gradient-to-t from-botanical to-sage transition-all"
                          style={{ height: `${pct}%` }}
                          title={`${d.date}: ${d.orders} orders, ₹${d.revenueInr}`}
                        />
                        <span className="text-[10px] text-botanical-charcoal/70">{d.date.slice(5)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recent Orders */}
              <div className="lg:col-span-5 rounded-card bg-white border border-beige-border p-6 shadow-soft">
                <h2 className="font-serif text-xl text-botanical mb-4">Recent Orders</h2>
                <div className="space-y-3">
                  {data.orders.slice(0, 5).map((o) => (
                    <div key={o.id} className="rounded-xl bg-cream border border-beige-border p-3 text-xs flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-botanical">{o.order_number} · {o.customer_name}</p>
                        <p className="text-botanical-charcoal/75">{o.delivery_date} · {o.status}</p>
                      </div>
                      <span className="font-semibold text-botanical">₹{o.total_inr.toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* TAB 2: ORDERS */}
        {tab === 'orders' && (
          <div className="rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-xl text-botanical flex items-center gap-2">
                <ShoppingBag className="w-5 h-5" /> Manage Orders
              </h2>
              <div className="flex flex-wrap gap-2">
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search order ID, name, phone..."
                  className="min-h-[40px] rounded-pill border border-beige-border bg-cream px-4 text-xs"
                />
                <select
                  aria-label="Filter order status"
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="min-h-[40px] rounded-pill border border-beige-border bg-cream px-3 text-xs"
                >
                  <option value="all">All Statuses</option>
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-beige-border text-botanical/75">
                    <th className="py-2.5 pr-3">Order</th>
                    <th className="py-2.5 pr-3">Customer</th>
                    <th className="py-2.5 pr-3">Delivery Window</th>
                    <th className="py-2.5 pr-3">Total & Payment</th>
                    <th className="py-2.5 pr-3">Status (Triggers Notifications)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-beige-border/60">
                  {filteredOrders.map((o) => (
                    <tr key={o.id} className="align-top">
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-botanical">{o.order_number}</p>
                        <p className="text-[11px] text-botanical-charcoal/70">
                          {(o.items ?? []).map((i) => `${i.product_name} (${i.size_label}) ×${i.quantity}`).join(', ')}
                        </p>
                        {o.hide_price_on_receipt && (
                          <span className="inline-block mt-1 px-2 py-0.5 rounded bg-blush text-[10px] font-semibold text-botanical">
                            Gift Receipt: Hide Prices
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-medium">{o.customer_name}</p>
                        <p className="text-botanical-charcoal/75">{o.customer_phone}</p>
                        <p className="text-botanical-charcoal/70">{o.address_line} {o.pincode || ''}</p>
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-medium">{o.delivery_date}</p>
                        <p className="text-botanical-charcoal/75">{o.slot_label}</p>
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-botanical">₹{o.total_inr.toLocaleString('en-IN')}</p>
                        <p className="capitalize text-botanical-charcoal/75">{o.payment_status} ({o.payment_provider})</p>
                      </td>
                      <td className="py-3 pr-3">
                        <select
                          aria-label={`Status for ${o.order_number}`}
                          value={o.status}
                          onChange={(e) => updateOrderStatus(o.order_number, e.target.value as OrderStatus)}
                          className="min-h-[36px] rounded-xl border border-beige-border bg-cream px-2.5 text-xs font-medium"
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: PRODUCTS */}
        {tab === 'products' && (
          <div className="rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-xl text-botanical flex items-center gap-2">
                <Package className="w-5 h-5" /> Catalogue & Stock
              </h2>
              <div className="flex flex-wrap gap-2">
                <input
                  type="search"
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder="Filter products..."
                  className="min-h-[40px] rounded-pill border border-beige-border bg-cream px-4 text-xs"
                />
                <button
                  type="button"
                  onClick={openNewProductModal}
                  className="min-h-[40px] px-4 rounded-pill bg-botanical text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Add Product
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-beige-border text-botanical/75">
                    <th className="py-2 pr-3">Product</th>
                    <th className="py-2 pr-3">Category</th>
                    <th className="py-2 pr-3">Prices (S / M / L)</th>
                    <th className="py-2 pr-3">Stock</th>
                    <th className="py-2 pr-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-beige-border/60">
                  {filteredProducts.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-3">
                        <p className="font-semibold text-botanical">
                          {p.name}{' '}
                          {p.is_demo && (
                            <span className="ml-1 px-1.5 py-0.5 rounded bg-blush text-[10px] text-botanical">Demo</span>
                          )}
                        </p>
                        <p className="text-[11px] text-botanical-charcoal/70">{p.flower_type}</p>
                      </td>
                      <td className="py-2.5 pr-3">{p.category_name}</td>
                      <td className="py-2.5 pr-3">
                        {p.variants.map((v) => `₹${v.price_inr}`).join(' / ')}
                      </td>
                      <td className="py-2.5 pr-3">{p.stock_count}</td>
                      <td className="py-2.5 pr-3 flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleOutOfStock(p)}
                          className={`px-2.5 py-1 rounded-pill border text-[11px] font-medium ${
                            p.is_available ? 'bg-sage-soft/50 border-sage text-botanical' : 'bg-blush border-rose-soft text-rose-deep'
                          }`}
                        >
                          {p.is_available ? 'In Stock' : 'Out of Stock'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditProductModal(p)}
                          className="px-2.5 py-1 rounded-pill border border-beige-border bg-cream text-[11px] font-medium"
                        >
                          Edit
                        </button>
                        {canManageAdminSettings && (
                          <button
                            type="button"
                            onClick={() => deleteProduct(p)}
                            aria-label={`Delete ${p.name}`}
                            className="p-1 text-rose-deep hover:bg-blush rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: SCHEDULE, SLOTS & PINCODES */}
        {tab === 'schedule' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Daily Order Cap & Slots */}
            <div className="rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4">
              <h2 className="font-serif text-xl text-botanical">Daily Cap & Delivery Slots</h2>
              <div className="flex items-center gap-3">
                <label className="text-xs font-semibold">Peak-Day Global Daily Cap:</label>
                <input
                  type="number"
                  defaultValue={data.settings.daily_order_cap}
                  onBlur={(e) =>
                    adminAction('update_settings', { daily_order_cap: Number(e.target.value) }, 'Daily order cap saved.')
                  }
                  className="w-24 min-h-[38px] rounded-xl border border-beige-border bg-cream px-3 text-sm"
                />
              </div>
              <div className="space-y-2.5">
                {data.slots.map((slot) => (
                  <div key={slot.id} className="rounded-xl bg-cream border border-beige-border p-3 flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-botanical">{slot.label}</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        defaultValue={slot.max_capacity}
                        aria-label={`Capacity for ${slot.label}`}
                        onBlur={(e) =>
                          adminAction(
                            'update_slot',
                            { id: slot.id, max_capacity: Number(e.target.value), active: slot.active },
                            `Updated capacity for ${slot.label}`
                          )
                        }
                        className="w-16 min-h-[34px] rounded-lg border border-beige-border bg-white px-2 text-center"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          adminAction(
                            'update_slot',
                            { id: slot.id, max_capacity: slot.max_capacity, active: !slot.active },
                            `${slot.label} ${!slot.active ? 'enabled' : 'disabled'}`
                          )
                        }
                        className={`px-3 py-1 rounded-pill font-semibold ${
                          slot.active ? 'bg-sage-soft text-botanical' : 'bg-blush text-rose-deep'
                        }`}
                      >
                        {slot.active ? 'Active' : 'Paused'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Holidays & Busy Dates */}
            <div className="rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4">
              <h2 className="font-serif text-xl text-botanical flex items-center gap-2">
                <CalendarOff className="w-5 h-5" /> Holidays & Blocked Busy Dates
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  adminAction(
                    'upsert_holiday',
                    { date_iso: newHolDate, reason: newHolReason, is_closed: true },
                    `Blocked ${newHolDate}`
                  );
                  setNewHolDate('');
                  setNewHolReason('');
                }}
                className="flex flex-wrap gap-2"
              >
                <input type="date" required value={newHolDate} onChange={(e) => setNewHolDate(e.target.value)} className="min-h-[38px] rounded-xl border border-beige-border bg-cream px-3 text-xs" />
                <input type="text" required value={newHolReason} onChange={(e) => setNewHolReason(e.target.value)} placeholder="Reason (e.g. Valentine's Cap Reached)" className="flex-1 min-h-[38px] rounded-xl border border-beige-border bg-cream px-3 text-xs" />
                <button type="submit" className="min-h-[38px] px-4 rounded-pill bg-botanical text-white text-xs font-semibold">Block Date</button>
              </form>
              <ul className="space-y-2 text-xs">
                {data.holidays.map((h) => (
                  <li key={h.id} className="flex items-center justify-between rounded-xl bg-cream border border-beige-border px-3 py-2">
                    <span><strong>{h.date_iso}</strong> — {h.reason}</span>
                    {canManageAdminSettings && (
                      <button
                        type="button"
                        onClick={() => adminAction('delete_holiday', { id: h.id }, 'Holiday removed')}
                        className="text-rose-deep hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* Pincodes */}
            <div className="lg:col-span-2 rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4">
              <h2 className="font-serif text-xl text-botanical">Delivery Pincodes & Charges</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  adminAction(
                    'upsert_pincode',
                    {
                      code: newPinCode,
                      area_name: newPinArea,
                      serviceable: true,
                      delivery_charge_inr: newPinCharge,
                      same_day_eligible: newPinSameDay,
                    },
                    `Saved pincode ${newPinCode}`
                  );
                  setNewPinCode('');
                  setNewPinArea('');
                }}
                className="flex flex-wrap gap-2 items-center"
              >
                <input type="text" required maxLength={6} value={newPinCode} onChange={(e) => setNewPinCode(e.target.value)} placeholder="560038" className="w-28 min-h-[38px] rounded-xl border border-beige-border bg-cream px-3 text-xs" />
                <input type="text" required value={newPinArea} onChange={(e) => setNewPinArea(e.target.value)} placeholder="Neighbourhood name" className="flex-1 min-w-[160px] min-h-[38px] rounded-xl border border-beige-border bg-cream px-3 text-xs" />
                <input type="number" required value={newPinCharge} onChange={(e) => setNewPinCharge(Number(e.target.value))} className="w-24 min-h-[38px] rounded-xl border border-beige-border bg-cream px-3 text-xs" />
                <label className="text-xs flex items-center gap-1.5">
                  <input type="checkbox" checked={newPinSameDay} onChange={(e) => setNewPinSameDay(e.target.checked)} /> Same-day
                </label>
                <button type="submit" className="min-h-[38px] px-4 rounded-pill bg-botanical text-white text-xs font-semibold">Save Pincode</button>
              </form>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                {data.pincodes.map((pin) => (
                  <div key={pin.code} className="rounded-xl bg-cream border border-beige-border p-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-botanical">{pin.code} · ₹{pin.delivery_charge_inr}</p>
                      <p className="text-botanical-charcoal/75">{pin.area_name}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        adminAction(
                          'upsert_pincode',
                          { ...pin, serviceable: !pin.serviceable },
                          `Updated ${pin.code}`
                        )
                      }
                      className={`px-2.5 py-1 rounded-pill text-[11px] font-semibold ${
                        pin.serviceable ? 'bg-sage-soft text-botanical' : 'bg-blush text-rose-deep'
                      }`}
                    >
                      {pin.serviceable ? 'Active' : 'Paused'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: PROMOS & BANNER */}
        {tab === 'promos' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4">
              <h2 className="font-serif text-xl text-botanical flex items-center gap-2">
                <Tag className="w-5 h-5" /> Discount Codes
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  adminAction(
                    'upsert_discount',
                    {
                      code: newDiscCode,
                      discount_type: newDiscType,
                      value: newDiscVal,
                      min_order_inr: newDiscMin,
                      max_uses: 250,
                      active: true,
                      description: `${newDiscVal}${newDiscType === 'percent' ? '%' : ' INR'} off`,
                    },
                    `Saved promo code ${newDiscCode.toUpperCase()}`
                  );
                  setNewDiscCode('');
                }}
                className="grid grid-cols-2 sm:grid-cols-5 gap-2"
              >
                <input type="text" required value={newDiscCode} onChange={(e) => setNewDiscCode(e.target.value)} placeholder="CODE" className="min-h-[38px] rounded-xl border border-beige-border bg-cream px-3 text-xs uppercase" />
                <select value={newDiscType} onChange={(e) => setNewDiscType(e.target.value as 'percent' | 'flat')} className="min-h-[38px] rounded-xl border border-beige-border bg-cream px-2 text-xs">
                  <option value="percent">% Off</option>
                  <option value="flat">₹ Flat</option>
                </select>
                <input type="number" required value={newDiscVal} onChange={(e) => setNewDiscVal(Number(e.target.value))} placeholder="Value" className="min-h-[38px] rounded-xl border border-beige-border bg-cream px-3 text-xs" />
                <input type="number" required value={newDiscMin} onChange={(e) => setNewDiscMin(Number(e.target.value))} placeholder="Min ₹" className="min-h-[38px] rounded-xl border border-beige-border bg-cream px-3 text-xs" />
                <button type="submit" className="min-h-[38px] rounded-pill bg-botanical text-white text-xs font-semibold">Add Code</button>
              </form>
              <ul className="space-y-2 text-xs">
                {data.discounts.map((d) => (
                  <li key={d.code} className="rounded-xl bg-cream border border-beige-border p-3 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-botanical">{d.code} ({d.discount_type === 'percent' ? `${d.value}%` : `₹${d.value}`})</p>
                      <p className="text-botanical-charcoal/75">Min ₹{d.min_order_inr} · Used {d.used_count}/{d.max_uses}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => adminAction('delete_discount', { code: d.code }, `Deleted ${d.code}`)}
                      className="text-rose-deep hover:underline"
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4">
              <h2 className="font-serif text-xl text-botanical">Storefront Promo Banner</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  adminAction(
                    'update_settings',
                    {
                      promo_banner: {
                        enabled: fd.get('enabled') === 'on',
                        text: String(fd.get('text')),
                        code: String(fd.get('code')),
                        href: String(fd.get('href')),
                      },
                    },
                    'Live promo banner updated.'
                  );
                }}
                className="space-y-3 text-xs"
              >
                <label className="flex items-center gap-2 font-medium">
                  <input type="checkbox" name="enabled" defaultChecked={data.settings.promo_banner.enabled} /> Show Top Promo Banner
                </label>
                <input name="text" defaultValue={data.settings.promo_banner.text} className="w-full min-h-[40px] rounded-xl border border-beige-border bg-cream px-3" />
                <div className="grid grid-cols-2 gap-2">
                  <input name="code" defaultValue={data.settings.promo_banner.code} placeholder="Code" className="min-h-[40px] rounded-xl border border-beige-border bg-cream px-3" />
                  <input name="href" defaultValue={data.settings.promo_banner.href} placeholder="/shop" className="min-h-[40px] rounded-xl border border-beige-border bg-cream px-3" />
                </div>
                <button type="submit" className="min-h-[40px] px-5 rounded-pill bg-botanical text-white font-semibold">Save Banner</button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 6: ENQUIRIES & SUBSCRIPTIONS */}
        {tab === 'enquiries' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4">
              <h2 className="font-serif text-xl text-botanical">Custom Orders & Enquiries</h2>
              <div className="space-y-3">
                {data.enquiries.map((eq) => (
                  <div key={eq.id} className="rounded-xl bg-cream border border-beige-border p-4 text-xs space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-botanical">{eq.id} · {eq.enquiry_type}</span>
                      <select
                        value={eq.status}
                        onChange={(e) => adminAction('update_enquiry_status', { id: eq.id, status: e.target.value }, 'Enquiry status updated')}
                        className="rounded-lg border border-beige-border bg-white px-2 py-1"
                      >
                        {['New', 'Quoted', 'Confirmed', 'Completed', 'Archived'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                    <p><strong>{eq.name}</strong> ({eq.phone} · {eq.email})</p>
                    <p>Occasion: {eq.occasion} · Date: {eq.required_date} · Budget: {eq.budget_range}</p>
                    {eq.instructions && <p className="italic text-botanical-charcoal/80">{eq.instructions}</p>}
                    {eq.reference_photos.length > 0 && (
                      <div className="flex gap-2 pt-1">
                        {eq.reference_photos.map((url, idx) => (
                          <a key={idx} href={url} target="_blank" rel="noopener noreferrer" className="underline text-botanical">
                            Photo {idx + 1}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4">
              <h2 className="font-serif text-xl text-botanical">Active Flower Subscriptions</h2>
              <div className="space-y-3">
                {data.subscriptions.map((s) => (
                  <div key={s.id} className="rounded-xl bg-cream border border-beige-border p-4 text-xs space-y-2">
                    <div className="flex justify-between">
                      <span className="font-semibold text-botanical">{s.plan_name}</span>
                      <span className="capitalize px-2 py-0.5 rounded-pill bg-white border border-beige-border">{s.status}</span>
                    </div>
                    <p>{s.customer_name} ({s.customer_email}) · Next: {s.next_delivery_date}</p>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => adminAction('update_subscription', { id: s.id, action: s.status === 'active' ? 'pause' : 'resume' }, 'Updated subscription')} className="px-2.5 py-1 rounded-pill bg-white border border-beige-border">
                        {s.status === 'active' ? 'Pause' : 'Resume'}
                      </button>
                      <button type="button" onClick={() => adminAction('update_subscription', { id: s.id, action: 'skip' }, 'Skipped next cycle')} className="px-2.5 py-1 rounded-pill bg-white border border-beige-border">
                        Skip Next
                      </button>
                      <button type="button" onClick={() => adminAction('update_subscription', { id: s.id, action: 'cancel' }, 'Subscription cancelled')} className="px-2.5 py-1 rounded-pill bg-white border border-rose-soft text-rose-deep">
                        Cancel
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: CUSTOMERS & STAFF ACCESS */}
        {tab === 'customers' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4">
              <h2 className="font-serif text-xl text-botanical flex items-center gap-2">
                <Users className="w-5 h-5" /> Customer Directory
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-beige-border text-botanical/75">
                      <th className="py-2">Customer</th>
                      <th className="py-2">Orders</th>
                      <th className="py-2">Paid Spend</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-beige-border/60">
                    {data.customers.map((c) => (
                      <tr key={c.email}>
                        <td className="py-2.5">
                          <p className="font-semibold text-botanical">{c.name}</p>
                          <p className="text-botanical-charcoal/75">{c.email} · {c.phone}</p>
                        </td>
                        <td className="py-2.5">{c.order_count}</td>
                        <td className="py-2.5 font-semibold">₹{c.total_spent_inr.toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Staff Security & Optional 2FA */}
            <div className="lg:col-span-5 rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4">
              <h2 className="font-serif text-xl text-botanical flex items-center gap-2">
                <Shield className="w-5 h-5" /> Staff Access & Optional 2FA
              </h2>
              <div className="rounded-xl bg-cream border border-beige-border p-4 text-xs space-y-2">
                <p className="font-semibold text-botanical">Your Account 2FA (TOTP)</p>
                {!twoFaSecret ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch('/api/admin/2fa', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ action: 'setup' }),
                        });
                        const j = await res.json();
                        if (j.secret) setTwoFaSecret(j.secret);
                      }}
                      className="px-3 py-1.5 rounded-pill bg-botanical text-white font-semibold"
                    >
                      Configure 2FA
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch('/api/admin/2fa', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ action: 'disable' }),
                        });
                        notify('2FA disabled for your account.');
                      }}
                      className="px-3 py-1.5 rounded-pill bg-white border border-beige-border"
                    >
                      Disable 2FA
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p>Add Base32 Secret to Google Authenticator / Authy: <code className="font-bold">{twoFaSecret}</code></p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={6}
                        value={twoFaCode}
                        onChange={(e) => setTwoFaCode(e.target.value)}
                        placeholder="6-digit code"
                        className="w-32 min-h-[36px] rounded-lg border border-beige-border bg-white px-2"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch('/api/admin/2fa', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ action: 'enable', secret: twoFaSecret, code: twoFaCode }),
                          });
                          const j = await res.json();
                          if (res.ok) {
                            setTwoFaSecret(null);
                            setTwoFaCode('');
                            notify('2FA enabled!');
                          } else {
                            notify(j.error || 'Invalid code');
                          }
                        }}
                        className="px-3 py-1.5 rounded-pill bg-botanical text-white font-semibold"
                      >
                        Verify & Enable
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {data.staff.role === 'Owner' && (
                <div className="space-y-2 pt-2">
                  <p className="text-xs font-semibold text-botanical">Team Roles (Owner View)</p>
                  {data.staffProfiles.map((sp) => (
                    <div key={sp.id} className="rounded-xl bg-cream border border-beige-border p-3 text-xs flex justify-between items-center">
                      <div>
                        <p className="font-semibold text-botanical">{sp.name} ({sp.role})</p>
                        <p className="text-botanical-charcoal/75">{sp.email}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded-pill bg-white border border-beige-border">
                        {sp.active ? 'Active' : 'Disabled'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 8: NOTIFICATIONS & AUDIT LOGS */}
        {tab === 'logs' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-3">
              <h2 className="font-serif text-xl text-botanical flex items-center gap-2">
                <Bell className="w-5 h-5" /> Email & WhatsApp Delivery Logs
              </h2>
              <div className="space-y-2 max-h-[480px] overflow-y-auto text-xs">
                {data.notifications.map((n) => (
                  <div key={n.id} className="rounded-xl bg-cream border border-beige-border p-3">
                    <div className="flex justify-between font-semibold text-botanical">
                      <span>{n.channel.toUpperCase()} · {n.template_name}</span>
                      <span>{n.status}</span>
                    </div>
                    <p className="text-botanical-charcoal/75 mt-0.5">To: {n.recipient} · Ref: {n.order_number || '-'}</p>
                    {n.error_message && <p className="text-rose-deep mt-0.5">{n.error_message}</p>}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-3">
              <h2 className="font-serif text-xl text-botanical">Staff Audit Trail</h2>
              <div className="space-y-2 max-h-[480px] overflow-y-auto text-xs">
                {data.auditLogs.map((a) => (
                  <div key={a.id} className="rounded-xl bg-cream border border-beige-border p-3">
                    <div className="flex justify-between font-semibold text-botanical">
                      <span>{a.action}</span>
                      <span>{a.staff_role}</span>
                    </div>
                    <p className="text-botanical-charcoal/75">{a.staff_email} → {a.entity_type} ({a.entity_id})</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 9: STAFF GUIDE */}
        {tab === 'guide' && (
          <div className="rounded-card bg-white border border-beige-border p-8 shadow-soft space-y-4 max-w-3xl">
            <h2 className="font-serif text-2xl text-botanical flex items-center gap-2">
              <BookOpen className="w-5 h-5" /> Petal & Stem — Quick Staff Guide
            </h2>
            <ol className="list-decimal pl-5 space-y-2.5 text-sm text-botanical-charcoal/90 leading-relaxed">
              <li><strong>Morning Prep:</strong> Check <em>Orders</em> filtered by &ldquo;Order Received&rdquo;. Print gift notes (watch for the pink <em>Gift Receipt: Hide Prices</em> badge!).</li>
              <li><strong>Updating Order Status:</strong> As soon as a bouquet moves from <em>Order Received → Preparing → Out for Delivery → Delivered</em>, change the status dropdown — the site automatically triggers the customer’s Email & WhatsApp status message.</li>
              <li><strong>Marking Out-of-Stock:</strong> If a stem runs out mid-day, open <em>Products</em> and click <em>In Stock</em> to toggle it to <em>Out of Stock</em> immediately on the live storefront.</li>
              <li><strong>Demo Seed Items:</strong> Products marked with a blush <em>Demo</em> tag are starter catalog entries. Edit or delete them as Meera photographs real bouquets.</li>
              <li><strong>Peak Days (Valentine’s / Mother’s Day):</strong> Open <em>Schedule & Pincodes</em> to lower slot capacities, set the daily order cap, or block busy dates before orders overflow.</li>
            </ol>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-botanical/25 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={saveProduct}
            className="max-w-lg w-full rounded-card bg-white border border-beige-border p-6 shadow-lift space-y-4 my-8"
          >
            <h2 className="font-serif text-2xl text-botanical">
              {editingProduct.id ? 'Edit Product' : 'Add New Product'}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Product Name *</label>
                <input type="text" required value={pName} onChange={(e) => setPName(e.target.value)} className="w-full min-h-[40px] rounded-xl border border-beige-border bg-cream px-3" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Category *</label>
                <select value={pCatId} onChange={(e) => setPCatId(e.target.value)} className="w-full min-h-[40px] rounded-xl border border-beige-border bg-cream px-3">
                  {data.categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Flower Type *</label>
                <input type="text" required value={pFlower} onChange={(e) => setPFlower(e.target.value)} className="w-full min-h-[40px] rounded-xl border border-beige-border bg-cream px-3" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Stock Count *</label>
                <input type="number" min={0} required value={pStock} onChange={(e) => setPStock(Number(e.target.value))} className="w-full min-h-[40px] rounded-xl border border-beige-border bg-cream px-3" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="block font-semibold mb-1">Small (₹)</label>
                <input type="number" required value={pPriceS} onChange={(e) => setPPriceS(Number(e.target.value))} className="w-full min-h-[40px] rounded-xl border border-beige-border bg-cream px-3" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Medium (₹)</label>
                <input type="number" required value={pPriceM} onChange={(e) => setPPriceM(Number(e.target.value))} className="w-full min-h-[40px] rounded-xl border border-beige-border bg-cream px-3" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Large (₹)</label>
                <input type="number" required value={pPriceL} onChange={(e) => setPPriceL(Number(e.target.value))} className="w-full min-h-[40px] rounded-xl border border-beige-border bg-cream px-3" />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-semibold mb-1">Description *</label>
              <textarea required rows={2} value={pDesc} onChange={(e) => setPDesc(e.target.value)} className="w-full rounded-xl border border-beige-border bg-cream p-3" />
            </div>

            <div className="text-xs space-y-1.5">
              <label className="block font-semibold">Upload Product Photo (optional)</label>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleProductImageUpload} className="text-xs" />
              {pImageUrl && <p className="text-botanical">Uploaded: {pImageUrl}</p>}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingProduct(null)} className="min-h-[40px] px-4 rounded-pill border border-beige-border text-xs">
                Cancel
              </button>
              <button type="submit" className="min-h-[40px] px-5 rounded-pill bg-botanical text-white text-xs font-semibold">
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
