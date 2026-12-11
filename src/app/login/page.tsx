'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Login failed');
        setLoading(false);
        return;
      }
      router.push('/account');
    } catch {
      setError('Unable to sign in right now.');
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-card bg-white border border-beige-border p-8 shadow-soft space-y-5">
        <div className="text-center">
          <h1 className="font-serif text-3xl text-botanical">Welcome Back</h1>
          <p className="mt-1 text-sm text-botanical-charcoal/80">Sign in to view your orders and flower subscriptions.</p>
        </div>

        {error && <p className="rounded-xl bg-blush p-3 text-xs text-rose-deep">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-botanical mb-1.5">Email *</label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="login-pw" className="block text-xs font-semibold text-botanical mb-1.5">Password *</label>
            <input
              id="login-pw"
              type="password"
              required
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
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-xs text-botanical-charcoal/80">
          New to Petal & Stem?{' '}
          <Link href="/register" className="text-botanical font-semibold underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
