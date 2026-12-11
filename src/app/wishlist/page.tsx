'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';
import { ProductCard } from '@/components/shop/ProductCard';
import type { Product } from '@/lib/types';

export default function WishlistPage() {
  const { wishlist } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/products')
      .then((r) => r.json())
      .then((d: { products: Product[] }) => {
        setProducts(d.products || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-serif text-display-lg text-botanical mb-2">Your Saved Wishlist</h1>
      <p className="text-sm text-botanical-charcoal/80 mb-8">
        Keep track of favourite bouquets for upcoming birthdays, anniversaries, and studio gifting.
      </p>

      {loading ? (
        <p className="text-sm text-botanical">Loading saved blooms...</p>
      ) : savedProducts.length === 0 ? (
        <div className="rounded-card bg-white border border-beige-border p-12 text-center shadow-soft">
          <Heart className="w-10 h-10 text-rose-soft mx-auto mb-3" />
          <p className="font-serif text-xl text-botanical">No saved flowers yet</p>
          <p className="mt-1 text-sm text-botanical-charcoal/80">Tap the heart icon on any arrangement to save it here.</p>
          <Link
            href="/shop"
            className="mt-5 inline-flex min-h-[44px] items-center px-6 rounded-pill bg-botanical text-white text-sm font-medium"
          >
            Explore Bouquets
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {savedProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
