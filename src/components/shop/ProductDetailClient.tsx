'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Calendar, Check, Heart, ShoppingBag, Star, Truck } from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';
import { trackViewItem } from '@/lib/analytics';
import { ResponsiveFlowerImage } from '@/components/ui/ResponsiveFlowerImage';
import { ProductCard } from './ProductCard';
import type { Product, Review } from '@/lib/types';
import type { DeliveryCheckResult } from '@/lib/delivery-engine';

export function ProductDetailClient({
  product,
  relatedProducts,
  initialReviews,
}: {
  product: Product;
  relatedProducts: Product[];
  initialReviews: Review[];
}) {
  const router = useRouter();
  const { addToCart, toggleWishlist, isWishlisted } = useStore();
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryInfo, setDeliveryInfo] = useState<DeliveryCheckResult | null>(null);
  const [giftMessage, setGiftMessage] = useState('');
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revSaving, setRevSaving] = useState(false);

  const variant = product.variants[selectedVariantIdx] ?? product.variants[0];
  const soldOut = !product.is_available || product.stock_count <= 0;
  const wishlisted = isWishlisted(product.id);
  const images = product.images.length > 0 ? product.images : [];

  useEffect(() => {
    trackViewItem({
      item_id: product.id,
      item_name: product.name,
      item_category: product.category_name,
      item_variant: variant?.size_label,
      price: variant?.price_inr ?? 0,
    });
  }, [product.id, product.name, product.category_name, variant?.size_label, variant?.price_inr]);

  useEffect(() => {
    let active = true;
    const url = deliveryDate ? `/api/delivery/check?date=${encodeURIComponent(deliveryDate)}` : '/api/delivery/check';
    fetch(url)
      .then((r) => r.json())
      .then((data: DeliveryCheckResult) => {
        if (!active) return;
        setDeliveryInfo(data);
        if (!deliveryDate) {
          setDeliveryDate(data.effectiveDate);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [deliveryDate]);

  function handleAdd(goCheckout = false) {
    if (soldOut || !variant) return;
    if (deliveryDate && typeof window !== 'undefined') {
      sessionStorage.setItem('petal_stem_preferred_date', deliveryDate);
    }
    addToCart({
      product_id: product.id,
      slug: product.slug,
      name: product.name,
      category_name: product.category_name || 'Fresh Blooms',
      size_label: variant.size_label,
      unit_price_inr: variant.price_inr,
      quantity,
      image_slug: images[0]?.slug,
      image_url: images[0]?.url,
      placeholder_label: product.placeholder_label,
      gift_note: giftMessage.trim(),
    });
    if (goCheckout) {
      router.push('/checkout');
    }
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setRevSaving(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: product.id,
          author_name: revName,
          occasion: product.occasions[0] || 'Everyday Blooms',
          rating: revRating,
          comment: revComment,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; review?: Review };
      if (res.ok && data.review) {
        setReviews((prev) => [data.review!, ...prev]);
        setRevName('');
        setRevComment('');
      }
    } finally {
      setRevSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 pb-28 md:pb-14">
      <nav aria-label="Breadcrumb" className="text-xs text-botanical-charcoal/75 mb-6 flex flex-wrap items-center gap-2">
        <Link href="/" className="hover:text-botanical">Home</Link>
        <span>/</span>
        <Link href={`/category/${product.category_slug}`} className="hover:text-botanical">{product.category_name}</Link>
        <span>/</span>
        <span className="text-botanical font-medium">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Image Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-card overflow-hidden bg-white border border-beige-border shadow-soft aspect-[4/5]">
            <ResponsiveFlowerImage
              imageSlug={images[activeImageIdx]?.slug}
              imageUrl={images[activeImageIdx]?.url}
              alt={images[activeImageIdx]?.alt || product.name}
              hasPlaceholder={product.has_placeholder_image}
              placeholderLabel={product.placeholder_label}
              priority
              className="h-full w-full"
            />
          </div>

          {images.length > 1 && (
            <div className="flex gap-3">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-20 h-24 rounded-xl overflow-hidden border-2 transition-all ${
                    activeImageIdx === idx ? 'border-botanical' : 'border-beige-border opacity-75'
                  }`}
                >
                  <ResponsiveFlowerImage imageSlug={img.slug} imageUrl={img.url} alt={img.alt} className="h-full w-full" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Options */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-semibold uppercase tracking-widest text-botanical/80">
                {product.category_name} · {product.flower_type}
              </span>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id, product.name)}
                className="min-h-[40px] px-3.5 rounded-pill border border-beige-border bg-white text-xs font-medium text-botanical inline-flex items-center gap-1.5 hover:bg-blush/40"
              >
                <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-deep text-rose-deep' : ''}`} />
                {wishlisted ? 'Saved' : 'Wishlist'}
              </button>
            </div>

            <h1 className="mt-2 font-serif text-display-lg text-botanical">{product.name}</h1>

            <div className="mt-3 flex items-baseline gap-3">
              <span className="font-serif text-3xl font-semibold text-botanical">
                ₹{variant?.price_inr.toLocaleString('en-IN')}
              </span>
              {variant?.stem_count && (
                <span className="text-sm text-botanical-charcoal/75">({variant.stem_count} fresh stems)</span>
              )}
              {soldOut ? (
                <span className="px-3 py-1 rounded-pill bg-blush text-rose-deep text-xs font-semibold">Sold Out</span>
              ) : (
                <span className="px-3 py-1 rounded-pill bg-sage-soft/70 text-botanical text-xs font-semibold">
                  In Stock ({product.stock_count} left)
                </span>
              )}
            </div>

            <p className="mt-4 text-base text-botanical-charcoal/90 leading-relaxed">{product.description}</p>
          </div>

          {/* Size Selector */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-botanical/80 mb-2.5">Select Size</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {product.variants.map((v, idx) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVariantIdx(idx)}
                  className={`min-h-[54px] px-4 py-2.5 rounded-2xl border text-left transition-all ${
                    selectedVariantIdx === idx
                      ? 'border-botanical bg-blush-50 shadow-sm'
                      : 'border-beige-border bg-white hover:bg-cream'
                  }`}
                >
                  <p className="text-sm font-semibold text-botanical flex items-center justify-between">
                    {v.size_label}
                    {selectedVariantIdx === idx && <Check className="w-4 h-4 text-botanical" />}
                  </p>
                  <p className="text-xs text-botanical-charcoal/80">₹{v.price_inr.toLocaleString('en-IN')}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Quantity & Delivery Date Picker */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prod-qty" className="block text-xs font-semibold uppercase tracking-wider text-botanical/80 mb-2">
                Quantity
              </label>
              <div className="inline-flex items-center rounded-pill border border-beige-border bg-white overflow-hidden">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="min-h-[44px] min-w-[44px] text-lg font-medium text-botanical hover:bg-cream"
                >
                  −
                </button>
                <input
                  id="prod-qty"
                  type="number"
                  min={1}
                  max={Math.max(1, product.stock_count)}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                  className="w-12 text-center text-sm font-semibold bg-transparent"
                />
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(product.stock_count || 30, q + 1))}
                  className="min-h-[44px] min-w-[44px] text-lg font-medium text-botanical hover:bg-cream"
                >
                  +
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="prod-delivery-date" className="block text-xs font-semibold uppercase tracking-wider text-botanical/80 mb-2">
                Preferred Delivery Date (IST)
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-botanical/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="prod-delivery-date"
                  type="date"
                  min={deliveryInfo?.todayIst}
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-beige-border bg-white text-sm"
                />
              </div>
            </div>
          </div>

          {deliveryInfo && (
            <div className="rounded-2xl bg-beige-soft/70 border border-beige-border p-3.5 text-xs text-botanical-charcoal flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-botanical shrink-0 mt-0.5" />
              <div>
                {deliveryInfo.cutoffPassed ? (
                  <p>{deliveryInfo.cutoffMessage}</p>
                ) : (
                  <p>Order before <strong>2:00 PM IST</strong> for same-day delivery across Bengaluru.</p>
                )}
                {deliveryInfo.autoMoved && deliveryInfo.autoMoveReason && (
                  <p className="mt-1 text-rose-deep font-medium">
                    Note: {deliveryInfo.autoMoveReason} Earliest open date: {deliveryInfo.effectiveDate}.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Gift Message */}
          <div>
            <label htmlFor="prod-gift-msg" className="block text-xs font-semibold uppercase tracking-wider text-botanical/80 mb-2">
              Handwritten Gift Card Message (Optional)
            </label>
            <textarea
              id="prod-gift-msg"
              rows={2}
              maxLength={240}
              value={giftMessage}
              onChange={(e) => setGiftMessage(e.target.value)}
              placeholder="Write a warm note for our florist to pen by hand..."
              className="w-full rounded-2xl border border-beige-border bg-white p-3.5 text-sm"
            />
          </div>

          {/* Primary Actions */}
          <div className="hidden md:flex items-center gap-3 pt-2">
            <button
              type="button"
              disabled={soldOut}
              onClick={() => handleAdd(false)}
              className="flex-1 min-h-[50px] px-6 rounded-pill bg-botanical text-white font-medium inline-flex items-center justify-center gap-2 hover:bg-botanical-hover transition-all active:scale-95 disabled:opacity-50"
            >
              <ShoppingBag className="w-4 h-4" />
              {soldOut ? 'Currently Sold Out' : 'Add to Cart'}
            </button>
            <button
              type="button"
              disabled={soldOut}
              onClick={() => handleAdd(true)}
              className="flex-1 min-h-[50px] px-6 rounded-pill bg-blush border border-rose-soft text-botanical font-semibold hover:bg-blush-200 transition-all active:scale-95 disabled:opacity-50"
            >
              Buy Now
            </button>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="mt-16 pt-12 border-t border-beige-border grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-serif text-2xl text-botanical">Customer Reviews ({reviews.length})</h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-botanical-charcoal/80">Be the first to leave a note about this arrangement.</p>
          ) : (
            <div className="space-y-4">
              {reviews.map((r) => (
                <div key={r.id} className="rounded-2xl bg-white border border-beige-border p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-serif font-medium text-botanical">{r.author_name}</span>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: r.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-botanical text-botanical" />
                      ))}
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-botanical-charcoal/90">{r.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleReviewSubmit} className="lg:col-span-5 rounded-card bg-white border border-beige-border p-6 space-y-4 h-fit">
          <h3 className="font-serif text-lg text-botanical">Share Your Experience</h3>
          <input
            type="text"
            required
            value={revName}
            onChange={(e) => setRevName(e.target.value)}
            placeholder="Your name"
            className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
          />
          <select
            aria-label="Rating"
            value={revRating}
            onChange={(e) => setRevRating(Number(e.target.value))}
            className="w-full min-h-[44px] rounded-xl border border-beige-border bg-cream px-3.5 text-sm"
          >
            <option value={5}>5 Stars — Loved it</option>
            <option value={4}>4 Stars — Great</option>
            <option value={3}>3 Stars — Good</option>
          </select>
          <textarea
            required
            rows={3}
            value={revComment}
            onChange={(e) => setRevComment(e.target.value)}
            placeholder="How were the blooms and delivery?"
            className="w-full rounded-xl border border-beige-border bg-cream p-3.5 text-sm"
          />
          <button
            type="submit"
            disabled={revSaving}
            className="min-h-[44px] px-6 rounded-pill bg-botanical text-white text-sm font-medium hover:bg-botanical-hover"
          >
            {revSaving ? 'Submitting...' : 'Submit Review'}
          </button>
        </form>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 pt-12 border-t border-beige-border">
          <h2 className="font-serif text-2xl text-botanical mb-6">Pairs Beautifully With</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((rp) => (
              <ProductCard key={rp.id} product={rp} />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Mobile Add-to-Cart Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-beige-border px-4 py-3 flex items-center justify-between gap-3 shadow-lift">
        <div>
          <p className="text-[11px] text-botanical-charcoal/70">{variant?.size_label}</p>
          <p className="font-serif text-lg font-semibold text-botanical">
            ₹{((variant?.price_inr ?? 0) * quantity).toLocaleString('en-IN')}
          </p>
        </div>
        <button
          type="button"
          disabled={soldOut}
          onClick={() => handleAdd(false)}
          className="min-h-[44px] px-5 rounded-pill bg-botanical text-white text-sm font-medium disabled:opacity-50"
        >
          {soldOut ? 'Sold Out' : 'Add to Cart'}
        </button>
        <button
          type="button"
          disabled={soldOut}
          onClick={() => handleAdd(true)}
          className="min-h-[44px] px-4 rounded-pill bg-blush text-botanical text-sm font-semibold disabled:opacity-50"
        >
          Buy Now
        </button>
      </div>
    </div>
  );
}
