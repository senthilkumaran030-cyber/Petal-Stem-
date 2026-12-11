'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';
import { ResponsiveFlowerImage } from '@/components/ui/ResponsiveFlowerImage';

export default function CartPage() {
  const { cart, updateQuantity, removeFromCart } = useStore();
  const [discountInput, setDiscountInput] = useState('');
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [discountInr, setDiscountInr] = useState(0);
  const [discountMessage, setDiscountMessage] = useState<string | null>(null);
  const [pincode, setPincode] = useState('');
  const [deliveryChargeInr, setDeliveryChargeInr] = useState<number | null>(null);
  const [pincodeMsg, setPincodeMsg] = useState<string | null>(null);
  const [serverSubtotal, setServerSubtotal] = useState<number | null>(null);

  const localSubtotal = cart.reduce((sum, item) => sum + item.unit_price_inr * item.quantity, 0);

  useEffect(() => {
    if (cart.length === 0) {
      setServerSubtotal(0);
      setDiscountInr(0);
      return;
    }
    fetch('/api/cart/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: cart.map((i) => ({ product_id: i.product_id, size_label: i.size_label, quantity: i.quantity })),
        fulfillmentType: 'delivery',
        pincode: pincode.trim() || null,
        discountCode: appliedCode,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) {
          setServerSubtotal(d.subtotalInr);
          setDiscountInr(d.discountInr);
          if (d.pincodeRule) {
            setDeliveryChargeInr(d.pincodeRule.serviceable ? d.pincodeRule.delivery_charge_inr : null);
            setPincodeMsg(
              d.pincodeRule.serviceable
                ? `${d.pincodeRule.area_name} · Delivery ₹${d.pincodeRule.delivery_charge_inr}`
                : `${d.pincodeRule.area_name} is unserviceable — Shop Pickup available`
            );
          }
        }
      })
      .catch(() => {});
  }, [cart, appliedCode, pincode]);

  async function applyPromo(e: React.FormEvent) {
    e.preventDefault();
    setDiscountMessage(null);
    if (!discountInput.trim() || cart.length === 0) return;

    const res = await fetch('/api/cart/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: cart.map((i) => ({ product_id: i.product_id, size_label: i.size_label, quantity: i.quantity })),
        fulfillmentType: 'delivery',
        pincode: pincode.trim() || null,
        discountCode: discountInput.trim(),
      }),
    });
    const d = await res.json();
    if (!res.ok || d.discountError) {
      setAppliedCode(null);
      setDiscountInr(0);
      setDiscountMessage(d.discountError || d.error || 'Invalid promo code.');
      return;
    }
    setAppliedCode(d.appliedCode);
    setDiscountInr(d.discountInr);
    setDiscountMessage(`Code ${d.appliedCode} applied (−₹${d.discountInr.toLocaleString('en-IN')})`);
    if (typeof window !== 'undefined' && d.appliedCode) {
      sessionStorage.setItem('petal_stem_promo', d.appliedCode);
    }
  }

  async function checkPincode(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(pincode.trim())) {
      setPincodeMsg('Enter a 6-digit Bengaluru pincode (e.g. 560038).');
      return;
    }
    const res = await fetch(`/api/delivery/check?pincode=${encodeURIComponent(pincode.trim())}`);
    const d = await res.json();
    if (d.pincodeStatus.serviceable) {
      setDeliveryChargeInr(d.pincodeStatus.deliveryChargeInr);
      setPincodeMsg(`${d.pincodeStatus.areaName} · Delivery ₹${d.pincodeStatus.deliveryChargeInr}`);
    } else {
      setDeliveryChargeInr(null);
      setPincodeMsg(d.pincodeStatus.reason);
    }
  }

  const subtotal = serverSubtotal ?? localSubtotal;
  const totalEstimate = Math.max(0, subtotal - discountInr + (deliveryChargeInr ?? 0));

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-serif text-display-lg text-botanical mb-8">Your Floral Basket</h1>

      {cart.length === 0 ? (
        <div className="rounded-card bg-white border border-beige-border p-12 text-center shadow-soft">
          <ShoppingBag className="w-10 h-10 text-botanical/60 mx-auto mb-3" />
          <h2 className="font-serif text-2xl text-botanical">Your basket is empty</h2>
          <p className="mt-2 text-sm text-botanical-charcoal/80">
            Explore seasonal bouquets, single stems, and thoughtful botanical add-ons.
          </p>
          <Link
            href="/shop"
            className="mt-6 min-h-[46px] px-7 rounded-pill bg-botanical text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-botanical-hover"
          >
            Browse Flowers
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            {cart.map((item) => (
              <div
                key={`${item.product_id}-${item.size_label}`}
                className="rounded-card bg-white border border-beige-border p-4 sm:p-5 flex gap-4 items-center shadow-soft"
              >
                <div className="w-24 h-28 rounded-2xl overflow-hidden shrink-0 bg-beige-soft">
                  <ResponsiveFlowerImage
                    imageSlug={item.image_slug}
                    imageUrl={item.image_url}
                    alt={item.name}
                    hasPlaceholder={!item.image_slug && !item.image_url}
                    placeholderLabel={item.placeholder_label}
                    className="h-full w-full"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <Link href={`/products/${item.slug}`} className="font-serif text-lg text-botanical hover:underline">
                    {item.name}
                  </Link>
                  <p className="text-xs text-botanical-charcoal/75 mt-0.5">
                    Size: {item.size_label} · ₹{item.unit_price_inr.toLocaleString('en-IN')} each
                  </p>
                  {item.gift_note && (
                    <p className="text-xs text-botanical mt-1 italic">Note: “{item.gift_note}”</p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <div className="inline-flex items-center rounded-pill border border-beige-border bg-cream">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.name} quantity`}
                        onClick={() => updateQuantity(item.product_id, item.size_label, item.quantity - 1)}
                        className="min-h-[38px] min-w-[38px] text-botanical font-semibold"
                      >
                        −
                      </button>
                      <span className="px-3 text-sm font-semibold">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${item.name} quantity`}
                        onClick={() => updateQuantity(item.product_id, item.size_label, item.quantity + 1)}
                        className="min-h-[38px] min-w-[38px] text-botanical font-semibold"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.product_id, item.size_label)}
                      className="text-xs text-rose-deep hover:underline inline-flex items-center gap-1 min-h-[38px]"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="font-serif text-lg font-semibold text-botanical">
                    ₹{(item.unit_price_inr * item.quantity).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Summary Panel */}
          <aside className="lg:col-span-4 rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-5">
            <h2 className="font-serif text-xl text-botanical">Order Summary</h2>

            <form onSubmit={applyPromo} className="space-y-2">
              <label htmlFor="cart-promo" className="text-xs font-semibold text-botanical/80 uppercase tracking-wider">
                Promo Code (Try BLOOM10)
              </label>
              <div className="flex gap-2">
                <input
                  id="cart-promo"
                  type="text"
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value)}
                  placeholder="BLOOM10"
                  className="flex-1 min-h-[42px] rounded-xl border border-beige-border bg-cream px-3 text-sm uppercase"
                />
                <button
                  type="submit"
                  className="min-h-[42px] px-4 rounded-xl bg-blush text-botanical text-xs font-semibold hover:bg-blush-200"
                >
                  Apply
                </button>
              </div>
              {discountMessage && (
                <p className={`text-xs flex items-center gap-1 ${appliedCode ? 'text-botanical' : 'text-rose-deep'}`}>
                  <Tag className="w-3.5 h-3.5" /> {discountMessage}
                </p>
              )}
            </form>

            <form onSubmit={checkPincode} className="space-y-2">
              <label htmlFor="cart-pin" className="text-xs font-semibold text-botanical/80 uppercase tracking-wider">
                Estimate Pincode Delivery
              </label>
              <div className="flex gap-2">
                <input
                  id="cart-pin"
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="e.g. 560038"
                  className="flex-1 min-h-[42px] rounded-xl border border-beige-border bg-cream px-3 text-sm"
                />
                <button
                  type="submit"
                  className="min-h-[42px] px-4 rounded-xl border border-beige-border bg-white text-botanical text-xs font-semibold hover:bg-cream"
                >
                  Check
                </button>
              </div>
              {pincodeMsg && <p className="text-xs text-botanical-charcoal/85">{pincodeMsg}</p>}
            </form>

            <div className="space-y-2.5 pt-4 border-t border-beige-border text-sm">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-medium">₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              {discountInr > 0 && (
                <div className="flex justify-between text-botanical">
                  <span>Discount ({appliedCode})</span>
                  <span>−₹{discountInr.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Delivery</span>
                <span>{deliveryChargeInr !== null ? `₹${deliveryChargeInr}` : 'Calculated at checkout'}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-beige-border font-serif text-xl font-semibold text-botanical">
                <span>Estimated Total</span>
                <span>₹{totalEstimate.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <Link
              href="/checkout"
              className="w-full min-h-[48px] px-6 rounded-pill bg-botanical text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-botanical-hover transition-colors"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
