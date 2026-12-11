'use client';

import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, subject, message, honeypot }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to send message.');
      } else {
        setSent(true);
        setName('');
        setEmail('');
        setPhone('');
        setSubject('');
        setMessage('');
      }
    } catch {
      setError('Network error sending message.');
    } finally {
      setLoading(false);
    }
  }

  const whatsappNum = process.env.NEXT_PUBLIC_SHOP_WHATSAPP || '918000000000';

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="text-center max-w-2xl mx-auto">
        <p className="text-xs font-semibold uppercase tracking-widest text-botanical/75">Visit or Write to Us</p>
        <h1 className="mt-1 font-serif text-display-lg text-botanical">Contact Petal & Stem</h1>
        <p className="mt-2 text-sm sm:text-base text-botanical-charcoal/85">
          Questions about same-day flowers, wedding quotes, or studio pickup? Call, WhatsApp, or visit our florist bench.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Info + Map */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-botanical shrink-0 mt-0.5" />
              <div>
                <p className="font-serif font-semibold text-botanical">Studio Address (Placeholder)</p>
                <p className="text-botanical-charcoal/80">12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-botanical shrink-0 mt-0.5" />
              <div>
                <p className="font-serif font-semibold text-botanical">Opening Hours (Placeholder)</p>
                <p className="text-botanical-charcoal/80">Monday – Sunday: 9:00 AM – 9:00 PM IST</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-botanical shrink-0" />
              <span>+91 80 0000 0000 (Client phone pending)</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-botanical shrink-0" />
              <span>hello@petalandstem.example</span>
            </div>

            <a
              href={`https://wa.me/${whatsappNum}?text=${encodeURIComponent('Hello Petal & Stem! I have a question about a bouquet.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 w-full min-h-[46px] rounded-pill bg-sage-soft/70 border border-sage text-botanical text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-sage-soft"
            >
              <MessageCircle className="w-4 h-4" />
              Chat on WhatsApp
            </a>
          </div>

          <div className="rounded-card overflow-hidden border border-beige-border bg-white shadow-soft h-64">
            <iframe
              title="Petal & Stem Indiranagar Map"
              src="https://www.google.com/maps?q=Indiranagar,Bengaluru,India&output=embed"
              className="w-full h-full border-0"
              loading="lazy"
            />
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7 rounded-card bg-white border border-beige-border p-6 sm:p-8 shadow-soft">
          <h2 className="font-serif text-2xl text-botanical mb-4">Send a Message</h2>

          {sent ? (
            <div className="rounded-2xl bg-sage-soft/60 p-6 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-botanical mx-auto" />
              <p className="font-serif text-xl text-botanical">Message Received</p>
              <p className="text-sm text-botanical-charcoal/85">Our studio team will reply shortly.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />
              {error && <p className="text-sm text-rose-deep">{error}</p>}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c-name" className="block text-xs font-semibold text-botanical mb-1.5">Name *</label>
                  <input id="c-name" type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm" />
                </div>
                <div>
                  <label htmlFor="c-phone" className="block text-xs font-semibold text-botanical mb-1.5">Phone</label>
                  <input id="c-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c-email" className="block text-xs font-semibold text-botanical mb-1.5">Email *</label>
                  <input id="c-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm" />
                </div>
                <div>
                  <label htmlFor="c-sub" className="block text-xs font-semibold text-botanical mb-1.5">Subject *</label>
                  <input id="c-sub" type="text" required value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm" />
                </div>
              </div>
              <div>
                <label htmlFor="c-msg" className="block text-xs font-semibold text-botanical mb-1.5">Message *</label>
                <textarea id="c-msg" rows={4} required value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-xl border border-beige-border bg-cream p-3.5 text-sm" />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="min-h-[46px] px-7 rounded-pill bg-botanical text-white text-sm font-medium hover:bg-botanical-hover"
              >
                {loading ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
