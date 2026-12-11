'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not register.');
        setLoading(false);
        return;
      }
      router.push('/account');
    } catch {
      setError('Unable to create account right now.');
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-card bg-white border border-beige-border p-8 shadow-soft space-y-5">
        <div className="text-center">
          <h1 className="font-serif text-3xl text-botanical">Create Your Account</h1>
          <p className="mt-1 text-sm text-botanical-charcoal/80">Manage your deliveries, subscriptions, and wishlist.</p>
        </div>

        {error && <p className="rounded-xl bg-blush p-3 text-xs text-rose-deep">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold text-botanical mb-1.5">Full Name *</label>
            <input
              id="reg-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold text-botanical mb-1.5">Email *</label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="reg-phone" className="block text-xs font-semibold text-botanical mb-1.5">Mobile Number *</label>
            <input
              id="reg-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="reg-pw" className="block text-xs font-semibold text-botanical mb-1.5">Password (min 6 chars) *</label>
            <input
              id="reg-pw"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[46px] rounded-pill bg-botanical text-white text-sm font-medium hover:bg-botanical-hover"
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-xs text-botanical-charcoal/80">
          Already have an account?{' '}
          <Link href="/login" className="text-botanical font-semibold underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
