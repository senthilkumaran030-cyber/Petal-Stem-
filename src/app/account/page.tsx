'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { LogOut, Package, Repeat } from 'lucide-react';
import type { Order, SubscriptionRecord } from '@/lib/types';

export default function AccountPage() {
  const [loading, setLoading] = useState(true);
  const [customer, setCustomer] = useState<{ id: string; name: string; email: string; phone: string } | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [subs, setSubs] = useState<SubscriptionRecord[]>([]);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => {
        setCustomer(d.customer || null);
        setOrders(d.orders || []);
        setSubs(d.subscriptions || []);
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleLogout() {
    await fetch('/api/auth/me', { method: 'DELETE' });
    setCustomer(null);
  }

  async function handleSubAction(id: string, action: 'pause' | 'resume' | 'skip' | 'cancel') {
    const res = await fetch(`/api/subscriptions/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const d = await res.json();
    if (res.ok && d.subscription) {
      setSubs((prev) => prev.map((s) => (s.id === id ? d.subscription : s)));
    }
  }

  if (loading) {
    return <div className="p-14 text-center text-sm text-botanical">Loading your account...</div>;
  }

  if (!customer) {
    return (
      <div className="mx-auto max-w-lg px-4 py-14 text-center">
        <div className="rounded-card bg-white border border-beige-border p-8 shadow-soft space-y-4">
          <h1 className="font-serif text-3xl text-botanical">Your Account</h1>
          <p className="text-sm text-botanical-charcoal/85">
            Sign in to check your past orders, pause or skip subscriptions, or track a delivery.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link href="/login" className="min-h-[44px] px-6 rounded-pill bg-botanical text-white text-sm font-medium inline-flex items-center">
              Sign In
            </Link>
            <Link href="/register" className="min-h-[44px] px-6 rounded-pill bg-cream border border-beige-border text-botanical text-sm font-medium inline-flex items-center">
              Register
            </Link>
          </div>
          <p className="text-xs text-botanical-charcoal/70 pt-2">
            Checked out as a guest? Use <Link href="/track-order" className="underline text-botanical">Track Order</Link> anytime.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-beige-border pb-6">
        <div>
          <h1 className="font-serif text-display-md text-botanical">Hello, {customer.name}</h1>
          <p className="text-sm text-botanical-charcoal/80">{customer.email} · {customer.phone}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="min-h-[42px] px-5 rounded-pill bg-white border border-beige-border text-xs font-semibold text-botanical inline-flex items-center gap-1.5 hover:bg-blush/40"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4">
          <h2 className="font-serif text-xl text-botanical flex items-center gap-2">
            <Package className="w-5 h-5" /> Your Orders ({orders.length})
          </h2>
          {orders.length === 0 ? (
            <p className="text-sm text-botanical-charcoal/75">No orders placed with this email yet.</p>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <div key={o.id} className="rounded-2xl bg-cream border border-beige-border p-4 text-sm flex justify-between gap-3">
                  <div>
                    <p className="font-semibold text-botanical">{o.order_number}</p>
                    <p className="text-xs text-botanical-charcoal/75">{o.delivery_date} · {o.status}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">₹{o.total_inr.toLocaleString('en-IN')}</p>
                    <Link href={`/track-order?order=${encodeURIComponent(o.order_number)}`} className="text-xs text-botanical underline">
                      Track
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4">
          <h2 className="font-serif text-xl text-botanical flex items-center gap-2">
            <Repeat className="w-5 h-5" /> Subscriptions ({subs.length})
          </h2>
          {subs.length === 0 ? (
            <p className="text-sm text-botanical-charcoal/75">
              No active plans. <Link href="/subscriptions" className="underline text-botanical">Explore weekly & monthly plans</Link>.
            </p>
          ) : (
            <div className="space-y-3">
              {subs.map((s) => (
                <div key={s.id} className="rounded-2xl bg-cream border border-beige-border p-4 text-sm space-y-2">
                  <div className="flex justify-between">
                    <span className="font-semibold text-botanical">{s.plan_name}</span>
                    <span className="text-xs capitalize px-2 py-0.5 rounded-pill bg-white border border-beige-border">{s.status}</span>
                  </div>
                  <p className="text-xs text-botanical-charcoal/80">Next delivery: {s.next_delivery_date}</p>
                  {s.status !== 'cancelled' && (
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => handleSubAction(s.id, s.status === 'active' ? 'pause' : 'resume')} className="text-xs px-3 py-1 rounded-pill bg-white border border-beige-border">
                        {s.status === 'active' ? 'Pause' : 'Resume'}
                      </button>
                      <button type="button" onClick={() => handleSubAction(s.id, 'skip')} className="text-xs px-3 py-1 rounded-pill bg-white border border-beige-border">
                        Skip Next
                      </button>
                      <button type="button" onClick={() => handleSubAction(s.id, 'cancel')} className="text-xs px-3 py-1 rounded-pill bg-white border border-rose-soft text-rose-deep">
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
