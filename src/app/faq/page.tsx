import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions',
  description: 'Answers on same-day delivery before 2 PM IST, flower care, custom orders, subscriptions, and studio pickup.',
};

const FAQS = [
  {
    q: 'What is the cutoff time for same-day flower delivery?',
    a: 'Orders placed before 2:00 PM IST are eligible for same-day delivery across serviceable pincodes (subject to slot capacity). After 2:00 PM IST, our checkout automatically shifts to the earliest available slot on the next open day.',
  },
  {
    q: 'Can I hide the price on the gift receipt?',
    a: 'Yes! On the checkout page, simply check "Hide prices on the printed gift receipt" and add your handwritten card message.',
  },
  {
    q: 'Can I pick up my bouquet directly from the shop?',
    a: 'Yes, choose "Pick Up from Shop" at checkout. Shop pickup carries zero delivery fee and can be scheduled in any available time window.',
  },
  {
    q: 'How do custom wedding and event orders work?',
    a: 'Visit our Create Your Bouquet page, select your event type, enter your preferred flowers, colours, and budget, and upload up to 4 inspiration photos. Meera will respond with a bespoke quote.',
  },
  {
    q: 'Can I pause or skip a flower subscription?',
    a: 'Yes. Both home and office subscriptions can be paused, resumed, skipped for the next cycle, or cancelled anytime from your Account or Subscriptions page.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'We accept UPI, Credit Cards, Debit Cards, and Netbanking via Razorpay with server-side signature verification.',
  },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-botanical/75">Help Centre</p>
        <h1 className="mt-1 font-serif text-display-lg text-botanical">Frequently Asked Questions</h1>
      </div>

      <div className="space-y-4">
        {FAQS.map((item) => (
          <details
            key={item.q}
            className="group rounded-card bg-white border border-beige-border p-5 sm:p-6 shadow-soft"
          >
            <summary className="font-serif text-lg text-botanical font-medium cursor-pointer list-none flex items-center justify-between gap-4">
              {item.q}
              <span className="text-botanical/60 group-open:rotate-45 transition-transform text-xl">+</span>
            </summary>
            <p className="mt-3 text-sm text-botanical-charcoal/85 leading-relaxed">{item.a}</p>
          </details>
        ))}
      </div>

      <div className="text-center pt-4">
        <p className="text-sm text-botanical-charcoal/80">
          Still have a question?{' '}
          <Link href="/contact" className="text-botanical font-semibold underline">
            Write to our studio team
          </Link>
        </p>
      </div>
    </div>
  );
}
