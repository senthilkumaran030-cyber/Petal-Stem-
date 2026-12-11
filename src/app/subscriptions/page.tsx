'use client';

import React, { useState } from 'react';
import { CheckCircle2, PauseCircle, PlayCircle, Repeat, SkipForward, XCircle } from 'lucide-react';
import type { SubscriptionRecord } from '@/lib/types';

const PLANS = [
  {
    id: 'home-weekly',
    name: 'Home Fresh Weekly',
    space: 'Home',
    frequency: 'Every Week',
    priceInr: 1199,
    description: 'Hand-tied seasonal dining bouquet delivered fresh every week.',
  },
  {
    id: 'home-monthly',
    name: 'Home Botanical Monthly',
    space: 'Home',
    frequency: 'Once a Month',
    priceInr: 1699,
    description: 'A lush statement arrangement of premium seasonal stems once a month.',
  },
  {
    id: 'office-weekly',
    name: 'Studio Desk Weekly Bloom',
    space: 'Office / Studio',
    frequency: 'Every Week',
    priceInr: 1399,
    description: 'Long-lasting, fragrance-balanced arrangements sized for reception & work desks.',
  },
  {
    id: 'office-monthly',
    name: 'Reception Statement Monthly',
    space: 'Office / Studio',
    frequency: 'Once a Month',
    priceInr: 2499,
    description: 'Architectural orchids, lilies, and foliage crafted for welcoming lobbies.',
  },
];

export default function SubscriptionsPage() {
  const [selectedPlanId, setSelectedPlanId] = useState(PLANS[0].id);
  const [flowerPreferences, setFlowerPreferences] = useState('');
  const [startDate, setStartDate] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [pincode, setPincode] = useState('560038');

  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Lookup & self-serve manage
  const [lookupEmail, setLookupEmail] = useState('');
  const [mySubs, setMySubs] = useState<SubscriptionRecord[]>([]);
  const [lookupDone, setLookupDone] = useState(false);

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    setFormMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: selectedPlanId,
          flowerPreferences,
          startDate,
          customerName,
          customerEmail,
          customerPhone,
          addressLine,
          pincode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormMsg({ type: 'err', text: data.error || 'Could not start subscription.' });
      } else {
        setFormMsg({
          type: 'ok',
          text: `Subscription ${data.subscription.id} started! First delivery scheduled for ${data.subscription.start_date}.`,
        });
        setLookupEmail(customerEmail);
        setMySubs((prev) => [data.subscription, ...prev]);
        setLookupDone(true);
      }
    } catch {
      setFormMsg({ type: 'err', text: 'Network error starting subscription.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function fetchCustomerSubs(e: React.FormEvent) {
    e.preventDefault();
    if (!lookupEmail.trim()) return;
    const res = await fetch(`/api/subscriptions?email=${encodeURIComponent(lookupEmail.trim())}`);
    const data = await res.json();
    setMySubs(data.subscriptions || []);
    setLookupDone(true);
  }

  async function handleAction(id: string, action: 'pause' | 'resume' | 'skip' | 'cancel') {
    const res = await fetch(`/api/subscriptions/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, email: lookupEmail || customerEmail }),
    });
    const data = await res.json();
    if (res.ok && data.subscription) {
      setMySubs((prev) => prev.map((s) => (s.id === id ? data.subscription : s)));
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 space-y-14">
      <div className="text-center max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-pill bg-blush text-botanical text-xs font-semibold">
          <Repeat className="w-3.5 h-3.5" /> Flower Subscriptions
        </span>
        <h1 className="mt-2 font-serif text-display-lg text-botanical">Fresh Blooms on Autopilot</h1>
        <p className="mt-2 text-sm sm:text-base text-botanical-charcoal/85">
          Weekly and monthly flower plans for homes and offices. Pause, skip a delivery, or cancel anytime — zero lock-in.
        </p>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {PLANS.map((plan) => {
          const selected = selectedPlanId === plan.id;
          return (
            <button
              key={plan.id}
              type="button"
              onClick={() => setSelectedPlanId(plan.id)}
              className={`rounded-card p-6 text-left border transition-all flex flex-col justify-between ${
                selected
                  ? 'bg-blush-50 border-botanical shadow-lift'
                  : 'bg-white border-beige-border shadow-soft hover:bg-cream'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-botanical/75">
                  <span>{plan.space}</span>
                  <span>{plan.frequency}</span>
                </div>
                <h2 className="mt-2 font-serif text-xl text-botanical">{plan.name}</h2>
                <p className="mt-2 text-xs text-botanical-charcoal/80 leading-relaxed">{plan.description}</p>
              </div>
              <div className="mt-5 pt-4 border-t border-beige-border/70 flex items-center justify-between">
                <span className="font-serif text-2xl font-semibold text-botanical">
                  ₹{plan.priceInr.toLocaleString('en-IN')}
                </span>
                {selected && <CheckCircle2 className="w-5 h-5 text-botanical" />}
              </div>
            </button>
          );
        })}
      </div>

      {/* Start Subscription Form & Self-Manage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form onSubmit={handleSubscribe} className="lg:col-span-7 rounded-card bg-white border border-beige-border p-6 sm:p-8 shadow-soft space-y-4">
          <h2 className="font-serif text-2xl text-botanical">
            Start “{PLANS.find((p) => p.id === selectedPlanId)?.name}”
          </h2>

          {formMsg && (
            <div
              className={`rounded-xl p-3 text-sm ${
                formMsg.type === 'ok' ? 'bg-sage-soft/60 text-botanical' : 'bg-blush text-rose-deep'
              }`}
            >
              {formMsg.text}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sub-name" className="block text-xs font-semibold text-botanical mb-1.5">Full Name / Studio *</label>
              <input
                id="sub-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sub-phone" className="block text-xs font-semibold text-botanical mb-1.5">Mobile Number *</label>
              <input
                id="sub-phone"
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sub-email" className="block text-xs font-semibold text-botanical mb-1.5">Email Address *</label>
              <input
                id="sub-email"
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sub-start" className="block text-xs font-semibold text-botanical mb-1.5">First Delivery Date *</label>
              <input
                id="sub-start"
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="sub-address" className="block text-xs font-semibold text-botanical mb-1.5">Delivery Address *</label>
              <input
                id="sub-address"
                type="text"
                required
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sub-pin" className="block text-xs font-semibold text-botanical mb-1.5">Pincode *</label>
              <input
                id="sub-pin"
                type="text"
                required
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sub-prefs" className="block text-xs font-semibold text-botanical mb-1.5">
              Flower & Scent Preferences (Optional)
            </label>
            <textarea
              id="sub-prefs"
              rows={2}
              value={flowerPreferences}
              onChange={(e) => setFlowerPreferences(e.target.value)}
              placeholder="e.g. No strong lilies, love pastel roses and eucalyptus..."
              className="w-full rounded-xl border border-beige-border bg-cream p-3.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[48px] px-7 rounded-pill bg-botanical text-white text-sm font-medium hover:bg-botanical-hover transition-colors disabled:opacity-50"
          >
            {submitting ? 'Scheduling Subscription...' : 'Activate Subscription Plan'}
          </button>
          <p className="text-xs text-botanical-charcoal/70">
            Note: In sandbox mode, recurring invoicing is logged cleanly without live Razorpay Subscriptions autopay billing until Razorpay Plan IDs are linked.
          </p>
        </form>

        {/* Manage Existing Subscription */}
        <div className="lg:col-span-5 rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4">
          <h2 className="font-serif text-xl text-botanical">Manage Your Subscription</h2>
          <p className="text-xs text-botanical-charcoal/80">
            Enter your subscription email (try <code>studio@example.com</code> for our sample plan) to pause, skip next delivery, or cancel.
          </p>
          <form onSubmit={fetchCustomerSubs} className="flex gap-2">
            <input
              type="email"
              required
              value={lookupEmail}
              onChange={(e) => setLookupEmail(e.target.value)}
              placeholder="studio@example.com"
              className="flex-1 min-h-[42px] rounded-xl border border-beige-border bg-cream px-3 text-sm"
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl bg-blush text-botanical text-xs font-semibold"
            >
              Find Plan
            </button>
          </form>

          {lookupDone && mySubs.length === 0 && (
            <p className="text-xs text-botanical-charcoal/75">No subscriptions found for that email.</p>
          )}

          <div className="space-y-3">
            {mySubs.map((sub) => (
              <div key={sub.id} className="rounded-2xl bg-cream border border-beige-border p-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <p className="font-serif font-semibold text-botanical">{sub.plan_name}</p>
                  <span className="px-2.5 py-0.5 rounded-pill bg-white border border-beige-border text-xs font-medium capitalize">
                    {sub.status}
                  </span>
                </div>
                <p className="text-xs text-botanical-charcoal/80">
                  Next delivery: <strong>{sub.next_delivery_date}</strong> · ₹{sub.price_inr.toLocaleString('en-IN')}/{sub.frequency}
                </p>
                {sub.status !== 'cancelled' && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {sub.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() => handleAction(sub.id, 'pause')}
                        className="px-3 py-1.5 rounded-pill bg-white border border-beige-border text-xs font-medium inline-flex items-center gap-1 hover:bg-blush/40"
                      >
                        <PauseCircle className="w-3.5 h-3.5" /> Pause
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleAction(sub.id, 'resume')}
                        className="px-3 py-1.5 rounded-pill bg-white border border-beige-border text-xs font-medium inline-flex items-center gap-1 hover:bg-sage-soft/50"
                      >
                        <PlayCircle className="w-3.5 h-3.5" /> Resume
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleAction(sub.id, 'skip')}
                      className="px-3 py-1.5 rounded-pill bg-white border border-beige-border text-xs font-medium inline-flex items-center gap-1 hover:bg-blush/40"
                    >
                      <SkipForward className="w-3.5 h-3.5" /> Skip Next
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction(sub.id, 'cancel')}
                      className="px-3 py-1.5 rounded-pill bg-white border border-rose-soft text-rose-deep text-xs font-medium inline-flex items-center gap-1 hover:bg-blush/40"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Cancel
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
