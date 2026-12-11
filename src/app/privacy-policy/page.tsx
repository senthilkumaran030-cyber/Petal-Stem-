import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How Petal & Stem collects, uses, and safeguards customer contact, delivery, and order records.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-14 space-y-5 text-sm leading-relaxed text-botanical-charcoal/90">
      <h1 className="font-serif text-display-md text-botanical">Privacy Policy</h1>
      <p>
        Petal & Stem respects your privacy. We collect only the information needed to craft, deliver, and communicate updates on your floral orders: your name, phone number, email address, delivery address/pincode, gift card message, and optional custom-order reference photos.
      </p>
      <h2 className="font-serif text-xl text-botanical pt-2">Payments & Card Security</h2>
      <p>
        Online payments are processed directly through Razorpay. Petal & Stem never stores or accesses your full card number, CVV, or UPI PIN.
      </p>
      <h2 className="font-serif text-xl text-botanical pt-2">Order Notifications & Analytics</h2>
      <p>
        We use your email and mobile number to send order confirmations and delivery status updates via Email and WhatsApp Business Cloud API. You may request deletion of your account or newsletter record anytime via our Contact page.
      </p>
    </div>
  );
}
