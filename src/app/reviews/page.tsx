'use client';

import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import type { Review } from '@/lib/types';

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [name, setName] = useState('');
  const [occasion, setOccasion] = useState('Birthday');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/reviews')
      .then((r) => r.json())
      .then((d) => setReviews(d.reviews || []));
  }, []);

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: null, author_name: name, occasion, rating, comment }),
      });
      const data = await res.json();
      if (res.ok && data.review) {
        setReviews((prev) => [data.review, ...prev]);
        setName('');
        setComment('');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="text-center max-w-2xl mx-auto">
        <p className="text-xs font-semibold uppercase tracking-widest text-botanical/75">Customer Voices</p>
        <h1 className="mt-1 font-serif text-display-lg text-botanical">Customer Reviews</h1>
        <p className="mt-2 text-sm sm:text-base text-botanical-charcoal/85">
          Stories from neighbourhood deliveries, anniversaries, weddings, and studio subscriptions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
          {reviews.map((rev) => (
            <article key={rev.id} className="rounded-card bg-white border border-beige-border p-6 shadow-soft flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1 mb-3">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-botanical text-botanical" />
                  ))}
                </div>
                <p className="text-sm text-botanical-charcoal/90 leading-relaxed">“{rev.comment}”</p>
              </div>
              <div className="mt-4 pt-3 border-t border-beige-border/70">
                <p className="font-serif font-medium text-botanical text-sm">{rev.author_name}</p>
                <p className="text-xs text-botanical-charcoal/70">{rev.occasion}</p>
              </div>
            </article>
          ))}
        </div>

        <form onSubmit={submitReview} className="lg:col-span-4 rounded-card bg-white border border-beige-border p-6 shadow-soft space-y-4">
          <h2 className="font-serif text-xl text-botanical">Leave a Review</h2>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your Name"
            className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
          />
          <select
            aria-label="Occasion"
            value={occasion}
            onChange={(e) => setOccasion(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
          >
            <option value="Birthday">Birthday</option>
            <option value="Anniversary">Anniversary</option>
            <option value="Wedding">Wedding</option>
            <option value="Everyday Blooms">Everyday Blooms</option>
            <option value="Subscription">Subscription</option>
          </select>
          <select
            aria-label="Star rating"
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
          >
            <option value={5}>5 Stars</option>
            <option value={4}>4 Stars</option>
            <option value={3}>3 Stars</option>
          </select>
          <textarea
            required
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Tell us about your flowers..."
            className="w-full rounded-xl border border-beige-border bg-cream p-3.5 text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[44px] rounded-pill bg-botanical text-white text-sm font-medium hover:bg-botanical-hover"
          >
            {saving ? 'Posting...' : 'Post Review'}
          </button>
        </form>
      </div>
    </div>
  );
}
