'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('meera@petalandstem.in');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [needs2fa, setNeeds2fa] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, totpCode: totpCode || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.requires2fa) setNeeds2fa(true);
        setError(data.error || 'Sign-in failed');
        setLoading(false);
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setError('Network error signing in.');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-card bg-white border border-beige-border p-8 shadow-lift space-y-5">
        <div className="text-center space-y-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/brand/petal-stem-logo-transparent.webp"
            alt="Petal & Stem"
            className="h-14 w-auto mx-auto object-contain"
          />
          <h1 className="font-serif text-2xl text-botanical flex items-center justify-center gap-2">
            <Lock className="w-5 h-5" /> Staff Studio Portal
          </h1>
          <p className="text-xs text-botanical-charcoal/75">
            Restricted to Petal & Stem Owner, Manager, and Florist Staff.
          </p>
        </div>

        {error && <p className="rounded-xl bg-blush p-3 text-xs text-rose-deep">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="adm-email" className="block text-xs font-semibold text-botanical mb-1.5">Staff Email</label>
            <input
              id="adm-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="adm-pw" className="block text-xs font-semibold text-botanical mb-1.5">Password</label>
            <input
              id="adm-pw"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
            />
          </div>

          {needs2fa && (
            <div>
              <label htmlFor="adm-2fa" className="block text-xs font-semibold text-botanical mb-1.5">
                Authenticator 6-Digit Code
              </label>
              <input
                id="adm-2fa"
                type="text"
                maxLength={6}
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="123456"
                className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm tracking-widest"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[46px] rounded-pill bg-botanical text-white text-sm font-medium hover:bg-botanical-hover"
          >
            {loading ? 'Signing in...' : 'Open Dashboard'}
          </button>
        </form>

        <div className="rounded-xl bg-beige-soft/70 border border-beige-border p-3 text-[11px] text-botanical-charcoal/80 space-y-1">
          <p className="font-semibold text-botanical">Development / Demo Staff Logins (change via .env):</p>
          <p>Owner: <code>meera@petalandstem.in</code> / <code>ChangeMeOwner2026!</code></p>
          <p>Manager: <code>manager@petalandstem.in</code> / <code>ChangeMeManager2026!</code></p>
          <p>Staff: <code>staff@petalandstem.in</code> / <code>ChangeMeStaff2026!</code></p>
        </div>
      </div>
    </div>
  );
}
