'use client';

import React from 'react';
import Link from 'next/link';
import { Heart, ShoppingBag } from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';
import { ResponsiveFlowerImage } from '@/components/ui/ResponsiveFlowerImage';
import type { Product } from '@/lib/types';

export function ProductCard({
  product,
  hideImage = false,
  imageOverride,
}: {
  product: Product;
  hideImage?: boolean;
  imageOverride?: { slug: string; dir?: 'catalog' | 'events'; alt: string };
}) {
  const { addToCart, toggleWishlist, isWishlisted } = useStore();
  const wishlisted = isWishlisted(product.id);

  const defaultVariant = product.variants[0];
  const minPrice = Math.min(...product.variants.map((v) => v.price_inr));
  const primaryImage = product.images[0];
  const soldOut = !product.is_available || product.stock_count <= 0;

  function handleQuickAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (soldOut || !defaultVariant) return;
    addToCart({
      product_id: product.id,
      slug: product.slug,
      name: product.name,
      category_name: product.category_name || 'Fresh Blooms',
      size_label: defaultVariant.size_label,
      unit_price_inr: defaultVariant.price_inr,
      quantity: 1,
      image_slug: primaryImage?.slug,
      image_url: primaryImage?.url,
      placeholder_label: product.placeholder_label,
    });
  }

  function handleWishlist(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id, product.name);
  }

  return (
    <article className="group rounded-card bg-white border border-beige-border shadow-soft hover:shadow-lift transition-all duration-300 hover:-translate-y-1 flex flex-col overflow-hidden">
      {!hideImage ? (
        <Link href={`/products/${product.slug}`} className="relative block aspect-[4/5] overflow-hidden bg-beige-soft">
          <ResponsiveFlowerImage
            imageSlug={imageOverride?.slug ?? primaryImage?.slug}
            imageUrl={imageOverride ? undefined : primaryImage?.url}
            imageDir={imageOverride?.dir ?? 'catalog'}
            alt={imageOverride?.alt ?? primaryImage?.alt ?? product.name}
            hasPlaceholder={imageOverride ? false : product.has_placeholder_image}
            placeholderLabel={product.placeholder_label}
            className="h-full w-full"
            imgClassName="h-full w-full object-cover transition-transform duration-500 ease-petal group-hover:scale-105"
            width={primaryImage?.width || 1200}
            height={primaryImage?.height || 1500}
          />

          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {soldOut && (
              <span className="px-2.5 py-1 rounded-pill bg-white/95 border border-rose-soft text-rose-deep text-[11px] font-semibold">
                Sold Out
              </span>
            )}
            {!soldOut && product.is_bestseller && (
              <span className="px-2.5 py-1 rounded-pill bg-blush/95 text-botanical text-[11px] font-semibold">
                Bestseller
              </span>
            )}
            {!soldOut && product.is_seasonal && (
              <span className="px-2.5 py-1 rounded-pill bg-cream/95 border border-sage/50 text-botanical text-[11px] font-medium">
                Seasonal
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleWishlist}
            aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className="absolute top-3 right-3 min-h-[40px] min-w-[40px] rounded-full bg-white/90 hover:bg-white border border-beige-border flex items-center justify-center text-botanical transition-transform active:scale-90"
          >
            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-deep text-rose-deep' : ''}`} />
          </button>
        </Link>
      ) : (
        <div className="px-4 sm:px-5 pt-4 flex items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {soldOut && (
              <span className="px-2.5 py-1 rounded-pill bg-cream border border-rose-soft text-rose-deep text-[11px] font-semibold">
                Sold Out
              </span>
            )}
            {!soldOut && product.is_bestseller && (
              <span className="px-2.5 py-1 rounded-pill bg-blush/95 text-botanical text-[11px] font-semibold">
                Bestseller
              </span>
            )}
            {!soldOut && product.is_seasonal && (
              <span className="px-2.5 py-1 rounded-pill bg-cream border border-sage/50 text-botanical text-[11px] font-medium">
                Seasonal
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleWishlist}
            aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className="min-h-[38px] min-w-[38px] rounded-full bg-cream hover:bg-blush/40 border border-beige-border flex items-center justify-center text-botanical transition-transform active:scale-90"
          >
            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-deep text-rose-deep' : ''}`} />
          </button>
        </div>
      )}

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-botanical/80 tracking-wide uppercase">
            {product.category_name}
          </p>
          <Link href={`/products/${product.slug}`} className="block mt-1">
            <h3 className="font-serif text-lg font-medium text-botanical group-hover:underline decoration-rose-soft underline-offset-4 line-clamp-1">
              {product.name}
            </h3>
          </Link>
          <p className="mt-1 text-xs sm:text-sm text-botanical-charcoal/80 line-clamp-2">
            {product.description}
          </p>
        </div>

        <div className="pt-2 border-t border-beige-border/70 flex items-center justify-between gap-2">
          <div>
            <span className="text-[11px] text-botanical-charcoal/70 block">From</span>
            <span className="text-base font-semibold text-botanical">
              ₹{minPrice.toLocaleString('en-IN')}
            </span>
          </div>

          <button
            type="button"
            disabled={soldOut}
            onClick={handleQuickAdd}
            className={`min-h-[44px] px-4 rounded-pill inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium transition-all active:scale-95 ${
              soldOut
                ? 'bg-grey-light text-botanical-charcoal/45 cursor-not-allowed'
                : 'bg-botanical text-white hover:bg-botanical-hover'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            {soldOut ? 'Sold Out' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}
