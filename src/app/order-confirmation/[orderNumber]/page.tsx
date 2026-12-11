import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckCircle2, Gift, PackageCheck } from 'lucide-react';
import { db } from '@/lib/db';
import { PurchaseAnalyticsBeacon } from '@/components/shop/PurchaseAnalyticsBeacon';

export const dynamic = 'force-dynamic';

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  const order = db.getOrderByNumber(orderNumber);
  if (!order) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-14">
      <PurchaseAnalyticsBeacon order={order} />

      <div className="rounded-card bg-white border border-beige-border p-8 sm:p-10 shadow-soft space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-sage-soft/70 text-botanical flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-botanical/75">
              {order.payment_provider === 'sandbox' ? 'Confirmed (Sandbox Mode)' : 'Payment Verified'}
            </p>
            <h1 className="font-serif text-display-md text-botanical mt-1">
              Thank you, {order.customer_name}!
            </h1>
            <p className="text-sm text-botanical-charcoal/85 mt-1">
              Your order <strong className="text-botanical">{order.order_number}</strong> is confirmed and scheduled.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl bg-cream border border-beige-border p-4 text-sm">
          <div>
            <p className="text-xs text-botanical-charcoal/70 uppercase">Fulfillment</p>
            <p className="font-medium text-botanical mt-0.5">
              {order.fulfillment_type === 'pickup' ? 'Shop Pickup' : 'Home Delivery'}
            </p>
            <p className="text-xs text-botanical-charcoal/80 mt-0.5">{order.address_line}</p>
          </div>
          <div>
            <p className="text-xs text-botanical-charcoal/70 uppercase">Scheduled Window (IST)</p>
            <p className="font-medium text-botanical mt-0.5">{order.delivery_date}</p>
            <p className="text-xs text-botanical-charcoal/80 mt-0.5">{order.slot_label}</p>
          </div>
        </div>

        {order.gift_message && (
          <div className="rounded-2xl bg-blush-50 border border-rose-soft/50 p-4 flex items-start gap-3 text-sm">
            <Gift className="w-4 h-4 text-botanical shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-botanical text-xs uppercase">Gift Card Note</p>
              <p className="mt-0.5 italic">“{order.gift_message}”</p>
            </div>
          </div>
        )}

        <div>
          <h2 className="font-serif text-lg text-botanical mb-3">Order Items</h2>
          <ul className="divide-y divide-beige-border/70 text-sm">
            {(order.items ?? []).map((item) => (
              <li key={item.id} className="py-2.5 flex justify-between">
                <span>
                  {item.product_name} ({item.size_label}) × {item.quantity}
                </span>
                {!order.hide_price_on_receipt && (
                  <span className="font-medium">
                    ₹{(item.unit_price_inr * item.quantity).toLocaleString('en-IN')}
                  </span>
                )}
              </li>
            ))}
          </ul>

          {order.hide_price_on_receipt ? (
            <p className="mt-3 text-xs text-botanical bg-beige-soft px-3 py-2 rounded-xl">
              Gift Receipt Mode enabled: Prices are hidden on this receipt.
            </p>
          ) : (
            <div className="mt-4 pt-3 border-t border-beige-border space-y-1 text-sm">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₹{order.subtotal_inr.toLocaleString('en-IN')}</span>
              </div>
              {order.discount_inr > 0 && (
                <div className="flex justify-between text-botanical">
                  <span>Discount ({order.discount_code})</span>
                  <span>−₹{order.discount_inr.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Delivery</span>
                <span>₹{order.delivery_charge_inr.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between pt-2 font-serif text-lg font-semibold text-botanical">
                <span>Total Paid</span>
                <span>₹{order.total_inr.toLocaleString('en-IN')}</span>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href={`/track-order?order=${encodeURIComponent(order.order_number)}`}
            className="min-h-[44px] px-6 rounded-pill bg-botanical text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-botanical-hover"
          >
            <PackageCheck className="w-4 h-4" />
            Track Order Status
          </Link>
          <Link
            href="/shop"
            className="min-h-[44px] px-6 rounded-pill bg-cream border border-beige-border text-botanical text-sm font-medium inline-flex items-center"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
