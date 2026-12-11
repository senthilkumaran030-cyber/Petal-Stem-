'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Package, Search, Truck } from 'lucide-react';

const STEPS = ['Order Received', 'Preparing', 'Out for Delivery', 'Delivered'];

interface TrackedOrder {
  order_number: string;
  customer_name: string;
  fulfillment_type: string;
  delivery_date: string;
  slot_label: string;
  status: string;
  payment_status: string;
  hide_price_on_receipt: boolean;
  total_inr: number | null;
  gift_message: string;
  items: { product_name: string; size_label: string; quantity: number; unit_price_inr: number | null }[];
}

function TrackOrderClient() {
  const sp = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(sp.get('order') || '');
  const [contact, setContact] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    order: TrackedOrder;
    notifications: { channel: string; template_name: string; status: string; created_at: string }[];
  } | null>(null);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber, contact }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResult(null);
        setError(data.error || 'Order not found.');
      } else {
        setResult(data);
      }
    } catch {
      setError('Unable to check order status right now.');
    } finally {
      setLoading(false);
    }
  }

  const currentStepIdx = result ? STEPS.indexOf(result.order.status) : -1;

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-botanical/75">Live Studio Updates</p>
        <h1 className="mt-1 font-serif text-display-lg text-botanical">Track Your Order</h1>
        <p className="mt-2 text-sm text-botanical-charcoal/80">
          Enter your Order ID and the matching phone or email used at checkout. Demo sample: <code>PS-2026-841209</code> + <code>9845012345</code>.
        </p>
      </div>

      <form onSubmit={handleLookup} className="rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="trk-id" className="block text-xs font-semibold text-botanical mb-1.5">Order ID *</label>
            <input
              id="trk-id"
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="PS-2026-841209"
              className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm uppercase"
            />
          </div>
          <div>
            <label htmlFor="trk-contact" className="block text-xs font-semibold text-botanical mb-1.5">Phone or Email *</label>
            <input
              id="trk-contact"
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="9845012345 or you@example.com"
              className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="min-h-[46px] px-7 rounded-pill bg-botanical text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-botanical-hover"
        >
          <Search className="w-4 h-4" />
          {loading ? 'Checking...' : 'Track Order'}
        </button>

        {error && <p className="text-sm text-rose-deep">{error}</p>}
      </form>

      {result && (
        <div className="mt-8 rounded-card bg-white border border-beige-border p-6 sm:p-8 shadow-soft space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-beige-border pb-4">
            <div>
              <p className="text-xs uppercase text-botanical/70 font-semibold">Order {result.order.order_number}</p>
              <h2 className="font-serif text-2xl text-botanical">{result.order.status}</h2>
            </div>
            <div className="text-right text-xs text-botanical-charcoal/80">
              <p>{result.order.fulfillment_type === 'pickup' ? 'Shop Pickup' : 'Delivery'}: <strong>{result.order.delivery_date}</strong></p>
              <p>{result.order.slot_label}</p>
            </div>
          </div>

          {result.order.status === 'Cancelled' ? (
            <div className="rounded-xl bg-blush p-4 text-sm text-rose-deep font-medium">
              This order has been cancelled. Contact our studio if you need assistance.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {STEPS.map((step, idx) => {
                const reached = idx <= currentStepIdx;
                return (
                  <div
                    key={step}
                    className={`rounded-2xl p-3.5 border text-center ${
                      reached ? 'bg-blush-50 border-botanical text-botanical' : 'bg-cream border-beige-border text-botanical-charcoal/50'
                    }`}
                  >
                    {idx === 2 ? (
                      <Truck className="w-5 h-5 mx-auto mb-1.5" />
                    ) : idx === 3 ? (
                      <CheckCircle2 className="w-5 h-5 mx-auto mb-1.5" />
                    ) : (
                      <Package className="w-5 h-5 mx-auto mb-1.5" />
                    )}
                    <p className="text-xs font-semibold">{step}</p>
                  </div>
                );
              })}
            </div>
          )}

          <div>
            <h3 className="font-serif text-base text-botanical mb-2">Items</h3>
            <ul className="divide-y divide-beige-border/70 text-sm">
              {result.order.items.map((it, idx) => (
                <li key={idx} className="py-2 flex justify-between">
                  <span>{it.product_name} ({it.size_label}) × {it.quantity}</span>
                  {it.unit_price_inr !== null && (
                    <span>₹{(it.unit_price_inr * it.quantity).toLocaleString('en-IN')}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {result.notifications.length > 0 && (
            <div className="pt-3 border-t border-beige-border">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-botanical/75 mb-2">
                Notification History
              </h3>
              <ul className="space-y-1 text-xs text-botanical-charcoal/80">
                {result.notifications.map((n, i) => (
                  <li key={i}>
                    {n.channel.toUpperCase()} · {n.template_name} · <span className="font-medium">{n.status}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-botanical">Loading order tracker...</div>}>
      <TrackOrderClient />
    </Suspense>
  );
}
