'use client';

import React, { useState } from 'react';
import { CheckCircle2, Sparkles } from 'lucide-react';

export function NewsletterSignup() {
  const [email, setEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('loading');
    setMessage('');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, honeypot }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setStatus('error');
        setMessage(data.error || 'Could not subscribe.');
        return;
      }
      setStatus('success');
      setMessage(data.message || 'Subscribed!');
      setEmail('');
    } catch {
      setStatus('error');
      setMessage('Network error. Please try again.');
    }
  }

  return (
    <div className="rounded-card bg-gradient-to-br from-blush-50 via-white to-beige-soft border border-beige-border p-8 sm:p-12 text-center shadow-soft">
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-pill bg-blush text-botanical text-xs font-semibold">
        <Sparkles className="w-3.5 h-3.5" />
        Seasonal Bloom Notes
      </span>
      <h2 className="mt-4 font-serif text-display-md text-botanical">
        First Access to Seasonal Stems & Festive Offers
      </h2>
      <p className="mt-2 max-w-xl mx-auto text-sm sm:text-base text-botanical-charcoal/85">
        Receive early Valentine’s, Mother’s Day, and Diwali pre-order alerts plus stem-care notes from Meera.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 max-w-md mx-auto flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          name="website"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="flex-1 min-h-[48px] rounded-pill border border-beige-border bg-white px-5 text-sm text-botanical-charcoal placeholder:text-botanical-charcoal/50"
        />
        <button
          type="submit"
          disabled={status === 'loading'}
          className="min-h-[48px] px-7 rounded-pill bg-botanical text-white text-sm font-medium hover:bg-botanical-hover transition-all active:scale-95 disabled:opacity-60"
        >
          {status === 'loading' ? 'Joining...' : 'Join List'}
        </button>
      </form>

      {status === 'success' && (
        <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-botanical">
          <CheckCircle2 className="w-4 h-4" />
          {message}
        </p>
      )}
      {status === 'error' && <p className="mt-3 text-sm text-rose-deep">{message}</p>}
    </div>
  );
}
