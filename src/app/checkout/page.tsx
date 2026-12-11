'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Clock, Lock, ShieldCheck, Store, Truck } from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';
import { trackBeginCheckout } from '@/lib/analytics';
import type { DeliveryCheckResult } from '@/lib/delivery-engine';
import type { FulfillmentType, Order } from '@/lib/types';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, clearCart } = useStore();

  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('delivery');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [pincode, setPincode] = useState('560038');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [slotId, setSlotId] = useState('');
  const [giftMessage, setGiftMessage] = useState('');
  const [hidePriceOnReceipt, setHidePriceOnReceipt] = useState(false);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [discountCode, setDiscountCode] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [schedule, setSchedule] = useState<DeliveryCheckResult | null>(null);
  const [totals, setTotals] = useState<{
    subtotalInr: number;
    discountInr: number;
    deliveryChargeInr: number;
    totalInr: number;
    appliedCode: string | null;
    discountError: string | null;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState('');

  // Sandbox Checkout Modal State
  const [sandboxModal, setSandboxModal] = useState<{
    order: Order;
    razorpayOrderId: string;
  } | null>(null);

  useEffect(() => {
    setIdempotencyKey(`idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);
    if (typeof window !== 'undefined') {
      const savedPromo = sessionStorage.getItem('petal_stem_promo');
      if (savedPromo) setDiscountCode(savedPromo);
      const prefDate = sessionStorage.getItem('petal_stem_preferred_date');
      if (prefDate) setDeliveryDate(prefDate);
    }
  }, []);

  // Poll Delivery Engine whenever fulfillmentType, pincode, or deliveryDate changes
  useEffect(() => {
    const params = new URLSearchParams({ fulfillmentType });
    if (deliveryDate) params.set('date', deliveryDate);
    if (fulfillmentType === 'delivery' && pincode.trim()) params.set('pincode', pincode.trim());

    fetch(`/api/delivery/check?${params.toString()}`)
      .then((r) => r.json())
      .then((data: DeliveryCheckResult) => {
        setSchedule(data);
        if (!deliveryDate || data.autoMoved) {
          setDeliveryDate(data.effectiveDate);
        }
        const currentSlotValid = data.dateAvailability.slots.some(
          (s) => s.slot.id === slotId && s.available
        );
        if (!currentSlotValid) {
          setSlotId(data.recommendedSlotId || '');
        }
      })
      .catch(() => {});
  }, [fulfillmentType, pincode, deliveryDate, slotId]);

  // Recalculate server-side totals
  useEffect(() => {
    if (cart.length === 0) return;
    fetch('/api/cart/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: cart.map((i) => ({ product_id: i.product_id, size_label: i.size_label, quantity: i.quantity })),
        fulfillmentType,
        pincode: fulfillmentType === 'delivery' ? pincode.trim() : null,
        discountCode: discountCode.trim() || null,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) {
          setTotals(d);
        }
      })
      .catch(() => {});
  }, [cart, fulfillmentType, pincode, discountCode]);

  useEffect(() => {
    if (cart.length > 0 && totals) {
      trackBeginCheckout(
        cart.map((c) => ({
          item_id: c.product_id,
          item_name: c.name,
          item_category: c.category_name,
          item_variant: c.size_label,
          price: c.unit_price_inr,
          quantity: c.quantity,
        })),
        totals.totalInr,
        totals.appliedCode
      );
    }
  }, [cart.length, totals?.totalInr]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (cart.length === 0) {
      setErrorMsg('Your basket is empty.');
      return;
    }
    if (!slotId) {
      setErrorMsg('Please select an available delivery time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/checkout/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey,
          customerName,
          customerEmail,
          customerPhone,
          fulfillmentType,
          addressLine,
          pincode: fulfillmentType === 'delivery' ? pincode.trim() : null,
          deliveryDate,
          slotId,
          giftMessage,
          hidePriceOnReceipt,
          specialInstructions,
          discountCode: discountCode.trim() || null,
          honeypot,
          items: cart.map((i) => ({
            product_id: i.product_id,
            size_label: i.size_label,
            quantity: i.quantity,
            gift_note: i.gift_note,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not create order.');
        // Regenerate idempotency key for retry after fixing validation error
        setIdempotencyKey(`idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);
        setSubmitting(false);
        return;
      }

      if (data.gateway.provider === 'razorpay' && window.Razorpay && data.gateway.keyId) {
        const rzp = new window.Razorpay({
          key: data.gateway.keyId,
          amount: data.gateway.amountPaise,
          currency: 'INR',
          name: 'Petal & Stem',
          description: `Order ${data.order.order_number}`,
          order_id: data.gateway.razorpayOrderId,
          prefill: { name: customerName, email: customerEmail, contact: customerPhone },
          theme: { color: '#355B43' },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            const verRes = await fetch('/api/checkout/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                orderNumber: data.order.order_number,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            if (verRes.ok) {
              clearCart();
              router.push(`/order-confirmation/${data.order.order_number}`);
            } else {
              setErrorMsg('Payment signature verification failed. Please contact support.');
            }
          },
        });
        rzp.open();
        setSubmitting(false);
        return;
      }

      // Sandbox Test Mode Checkout Modal
      setSandboxModal({
        order: data.order,
        razorpayOrderId: data.gateway.razorpayOrderId,
      });
      setSubmitting(false);
    } catch {
      setErrorMsg('Network error during checkout. Please try again.');
      setSubmitting(false);
    }
  }

  async function completeSandboxPayment(outcome: 'success' | 'fail') {
    if (!sandboxModal) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const authRes = await fetch('/api/checkout/verify', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: sandboxModal.order.order_number,
          outcome,
        }),
      });
      const authData = await authRes.json();

      if (outcome === 'fail' || !authRes.ok) {
        setSandboxModal(null);
        setErrorMsg(authData.error || 'Payment failed in Sandbox Mode.');
        setIdempotencyKey(`idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);
        setSubmitting(false);
        return;
      }

      const verifyRes = await fetch('/api/checkout/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: sandboxModal.order.order_number,
          razorpayOrderId: authData.razorpayOrderId,
          razorpayPaymentId: authData.razorpayPaymentId,
          razorpaySignature: authData.razorpaySignature,
        }),
      });

      if (!verifyRes.ok) {
        const vErr = await verifyRes.json();
        setErrorMsg(vErr.error || 'Signature verification failed.');
        setSandboxModal(null);
        setSubmitting(false);
        return;
      }

      clearCart();
      router.push(`/order-confirmation/${sandboxModal.order.order_number}`);
    } catch {
      setErrorMsg('Error verifying sandbox payment.');
      setSubmitting(false);
    }
  }

  if (cart.length === 0 && !sandboxModal) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-serif text-3xl text-botanical">Your basket is empty</h1>
        <p className="mt-2 text-sm text-botanical-charcoal/80">Add flowers to your basket before checking out.</p>
        <Link href="/shop" className="mt-6 inline-flex min-h-[44px] items-center px-6 rounded-pill bg-botanical text-white text-sm font-medium">
          Shop Flowers
        </Link>
      </div>
    );
  }

  const subtotalFallback = cart.reduce((s, i) => s + i.unit_price_inr * i.quantity, 0);

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="font-serif text-display-lg text-botanical">Guest Checkout</h1>
            <p className="text-sm text-botanical-charcoal/80">
              No account required · Verified server-side pricing & IST slot reservation
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-botanical bg-white border border-beige-border px-3.5 py-1.5 rounded-pill">
            <Lock className="w-3.5 h-3.5" /> SSL & Razorpay Verified
          </span>
        </div>

        {errorMsg && (
          <div role="alert" className="mb-6 rounded-2xl bg-blush border border-rose-soft p-4 flex items-start gap-3 text-sm text-botanical-charcoal">
            <AlertCircle className="w-5 h-5 text-rose-deep shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-botanical">Checkout Notice</p>
              <p>{errorMsg}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleCheckoutSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <input
            type="text"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="hidden"
          />

          {/* Left Form */}
          <div className="lg:col-span-7 space-y-6">
            {/* 1. Fulfillment Mode */}
            <section className="rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4">
              <h2 className="font-serif text-xl text-botanical">1. Delivery or Shop Pickup</h2>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFulfillmentType('delivery')}
                  className={`min-h-[54px] rounded-2xl border p-3.5 text-left flex items-center gap-3 transition-all ${
                    fulfillmentType === 'delivery'
                      ? 'border-botanical bg-blush-50'
                      : 'border-beige-border bg-cream'
                  }`}
                >
                  <Truck className="w-5 h-5 text-botanical shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-botanical">Local Delivery</p>
                    <p className="text-xs text-botanical-charcoal/75">Pincode-based fee</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setFulfillmentType('pickup')}
                  className={`min-h-[54px] rounded-2xl border p-3.5 text-left flex items-center gap-3 transition-all ${
                    fulfillmentType === 'pickup'
                      ? 'border-botanical bg-blush-50'
                      : 'border-beige-border bg-cream'
                  }`}
                >
                  <Store className="w-5 h-5 text-botanical shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-botanical">Pick Up from Shop</p>
                    <p className="text-xs text-botanical-charcoal/75">Zero delivery fee</p>
                  </div>
                </button>
              </div>

              {fulfillmentType === 'delivery' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  <div>
                    <label htmlFor="chk-pincode" className="block text-xs font-semibold text-botanical mb-1.5">
                      Delivery Pincode *
                    </label>
                    <input
                      id="chk-pincode"
                      type="text"
                      required
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="560038"
                      className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="chk-address" className="block text-xs font-semibold text-botanical mb-1.5">
                      Full Delivery Address *
                    </label>
                    <input
                      id="chk-address"
                      type="text"
                      required
                      value={addressLine}
                      onChange={(e) => setAddressLine(e.target.value)}
                      placeholder="Flat / House No., Street, Landmark"
                      className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
                    />
                  </div>
                </div>
              )}

              {schedule?.pincodeStatus && (
                <p
                  className={`text-xs rounded-xl px-3.5 py-2.5 ${
                    schedule.pincodeStatus.serviceable
                      ? 'bg-sage-soft/50 text-botanical'
                      : 'bg-blush text-rose-deep font-medium'
                  }`}
                >
                  {schedule.pincodeStatus.serviceable
                    ? `✓ ${schedule.pincodeStatus.areaName} — Delivery charge: ₹${schedule.pincodeStatus.deliveryChargeInr}`
                    : schedule.pincodeStatus.reason}
                </p>
              )}
            </section>

            {/* 2. Date & Slot (2 PM IST Cutoff Enforced) */}
            <section className="rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl text-botanical">2. Date & Time Slot (IST)</h2>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-botanical">
                  <Clock className="w-3.5 h-3.5" /> 2:00 PM IST Same-Day Cutoff
                </span>
              </div>

              {schedule?.cutoffPassed && (
                <div className="rounded-xl bg-blush-50 border border-rose-soft/60 p-3 text-xs text-botanical-charcoal">
                  {schedule.cutoffMessage}
                </div>
              )}
              {schedule?.autoMoved && schedule.autoMoveReason && (
                <div className="rounded-xl bg-beige-soft border border-beige-border p-3 text-xs text-botanical">
                  Auto-selected next open date ({schedule.effectiveDate}): {schedule.autoMoveReason}
                </div>
              )}

              <div>
                <label htmlFor="chk-date" className="block text-xs font-semibold text-botanical mb-1.5">
                  Delivery / Pickup Date *
                </label>
                <input
                  id="chk-date"
                  type="date"
                  required
                  min={schedule?.todayIst}
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="w-full sm:w-64 min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {schedule?.dateAvailability.slots.map((s) => {
                  const selected = slotId === s.slot.id && s.available;
                  return (
                    <button
                      key={s.slot.id}
                      type="button"
                      disabled={!s.available}
                      onClick={() => setSlotId(s.slot.id)}
                      className={`min-h-[60px] rounded-2xl border p-3 text-left transition-all ${
                        !s.available
                          ? 'bg-grey-light border-beige-border/60 text-botanical-charcoal/45 cursor-not-allowed'
                          : selected
                            ? 'bg-blush-50 border-botanical shadow-sm'
                            : 'bg-cream border-beige-border hover:bg-white'
                      }`}
                    >
                      <p className="text-sm font-semibold flex items-center justify-between">
                        <span>{s.slot.label}</span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-botanical" />}
                      </p>
                      <p className="text-xs mt-0.5">
                        {s.available ? `${s.remainingCapacity} slots left` : s.disabledReason}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 3. Recipient & Gift Options */}
            <section className="rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4">
              <h2 className="font-serif text-xl text-botanical">3. Contact & Gift Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="chk-name" className="block text-xs font-semibold text-botanical mb-1.5">Full Name *</label>
                  <input
                    id="chk-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="chk-phone" className="block text-xs font-semibold text-botanical mb-1.5">Mobile Number *</label>
                  <input
                    id="chk-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="9845012345"
                    className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="chk-email" className="block text-xs font-semibold text-botanical mb-1.5">Email Address (for order updates) *</label>
                <input
                  id="chk-email"
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="chk-gift" className="block text-xs font-semibold text-botanical mb-1.5">
                  Gift Card Message (Optional)
                </label>
                <textarea
                  id="chk-gift"
                  rows={2}
                  maxLength={400}
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  placeholder="Write your message for the recipient..."
                  className="w-full rounded-xl border border-beige-border bg-cream p-3.5 text-sm"
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm text-botanical-charcoal cursor-pointer">
                <input
                  type="checkbox"
                  checked={hidePriceOnReceipt}
                  onChange={(e) => setHidePriceOnReceipt(e.target.checked)}
                  className="w-4 h-4 accent-[#355B43]"
                />
                Hide prices on the printed gift receipt
              </label>

              <div>
                <label htmlFor="chk-notes" className="block text-xs font-semibold text-botanical mb-1.5">
                  Special Delivery Instructions (Optional)
                </label>
                <input
                  id="chk-notes"
                  type="text"
                  maxLength={400}
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="Gate code, call before arrival, etc."
                  className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
                />
              </div>
            </section>
          </div>

          {/* Right Order Summary */}
          <aside className="lg:col-span-5 rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-5 lg:sticky lg:top-24">
            <h2 className="font-serif text-xl text-botanical">Order Summary</h2>

            <ul className="divide-y divide-beige-border/70 text-sm">
              {cart.map((item) => (
                <li key={`${item.product_id}-${item.size_label}`} className="py-3 flex justify-between gap-3">
                  <div>
                    <p className="font-medium text-botanical">{item.name}</p>
                    <p className="text-xs text-botanical-charcoal/75">
                      {item.size_label} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-medium">₹{(item.unit_price_inr * item.quantity).toLocaleString('en-IN')}</span>
                </li>
              ))}
            </ul>

            <div>
              <label htmlFor="chk-promo" className="block text-xs font-semibold text-botanical mb-1.5">
                Discount Code
              </label>
              <input
                id="chk-promo"
                type="text"
                value={discountCode}
                onChange={(e) => setDiscountCode(e.target.value)}
                placeholder="BLOOM10"
                className="w-full min-h-[42px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm uppercase"
              />
              {totals?.discountError && <p className="mt-1 text-xs text-rose-deep">{totals.discountError}</p>}
            </div>

            <div className="space-y-2 pt-3 border-t border-beige-border text-sm">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₹{(totals?.subtotalInr ?? subtotalFallback).toLocaleString('en-IN')}</span>
              </div>
              {(totals?.discountInr ?? 0) > 0 && (
                <div className="flex justify-between text-botanical">
                  <span>Discount ({totals?.appliedCode})</span>
                  <span>−₹{totals!.discountInr.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>{fulfillmentType === 'pickup' ? 'Shop Pickup' : 'Delivery Charge'}</span>
                <span>₹{(totals?.deliveryChargeInr ?? 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-beige-border font-serif text-xl font-semibold text-botanical">
                <span>Payable Total</span>
                <span>₹{(totals?.totalInr ?? subtotalFallback).toLocaleString('en-IN')}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || (fulfillmentType === 'delivery' && schedule?.pincodeStatus.serviceable === false)}
              className="w-full min-h-[50px] px-6 rounded-pill bg-botanical text-white font-medium hover:bg-botanical-hover transition-all active:scale-95 disabled:opacity-50"
            >
              {submitting ? 'Reserving Slot & Preparing Payment...' : 'Pay & Confirm Order'}
            </button>

            <p className="text-xs text-center text-botanical-charcoal/70 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-botanical" />
              UPI, Debit/Credit Cards supported via Razorpay
            </p>
          </aside>
        </form>
      </div>

      {/* Sandbox Checkout Modal (Honest Test Mode when Razorpay Keys are Absent) */}
      {sandboxModal && (
        <div className="fixed inset-0 z-50 bg-botanical/25 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-card bg-white border border-beige-border p-6 shadow-lift space-y-4">
            <span className="inline-block px-3 py-1 rounded-pill bg-blush text-botanical text-xs font-semibold">
              Sandbox Payment Verification Mode
            </span>
            <h2 className="font-serif text-2xl text-botanical">
              Razorpay Test Mode · ₹{sandboxModal.order.total_inr.toLocaleString('en-IN')}
            </h2>
            <p className="text-sm text-botanical-charcoal/85">
              Order <strong>{sandboxModal.order.order_number}</strong> has reserved your blooms and delivery slot.
              Because live Razorpay API keys are not set in <code>.env</code>, test the cryptographic signature verification below:
            </p>
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => completeSandboxPayment('success')}
                className="w-full min-h-[46px] rounded-pill bg-botanical text-white text-sm font-medium hover:bg-botanical-hover"
              >
                {submitting ? 'Verifying Signature...' : 'Authorize Sandbox UPI / Card Payment'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => completeSandboxPayment('fail')}
                className="w-full min-h-[44px] rounded-pill bg-cream border border-rose-soft text-rose-deep text-sm font-medium hover:bg-blush/50"
              >
                Simulate Payment Failure (Restores Stock)
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
