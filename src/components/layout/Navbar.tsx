'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '@/components/providers/StoreProvider';
import { HeaderSearch } from '@/components/layout/HeaderSearch';
import type { PromoBannerSetting } from '@/lib/types';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/shop', label: 'Shop' },
  { href: '/category/fresh-bouquets', label: 'Bouquets' },
  { href: '/wedding-events', label: 'Wedding & Events' },
  { href: '/subscriptions', label: 'Subscriptions' },
  { href: '/about', label: 'About Us' },
  { href: '/contact', label: 'Contact' },
];

export function Navbar({ promoBanner }: { promoBanner: PromoBannerSetting }) {
  const pathname = usePathname();
  const { cartCount, cartPulse, wishlist, toastMessage, dismissToast } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  // Close menus on route change
  useEffect(() => {
    setMobileOpen(false);
    setMobileSearchOpen(false);
  }, [pathname]);

  // Hide storefront chrome on hidden admin routes so admin stays clean & focused
  if (pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {promoBanner?.enabled && (
        <div className="bg-blush text-botanical-charcoal text-xs sm:text-sm py-2 px-4 text-center border-b border-rose-soft/40">
          <Link href={promoBanner.href || '/shop'} className="hover:underline font-medium">
            {promoBanner.text}
          </Link>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-beige-border shadow-nav">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-3">
          {/* Left: Mobile Menu + Logo */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full text-botanical hover:bg-cream transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link href="/" className="flex items-center gap-2 shrink-0 py-1" aria-label="Petal & Stem Home">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/brand/petal-stem-logo-transparent.webp"
                alt="Petal & Stem"
                width={1048}
                height={853}
                className="h-12 sm:h-14 w-auto object-contain"
              />
            </Link>
          </div>

          {/* Center: Desktop Navigation */}
          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-4 xl:gap-6 whitespace-nowrap">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href || (item.href !== '/' && pathname?.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`link-underline text-sm font-medium transition-colors py-1 ${
                    active ? 'text-botanical font-semibold' : 'text-botanical-charcoal hover:text-botanical'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Inline Search Bar (md+), Mobile Search Toggle, Account, Wishlist, Cart */}
          <div className="flex items-center gap-1 sm:gap-2 flex-1 md:flex-initial justify-end min-w-0">
            <div className="hidden md:block w-56 lg:w-44 xl:w-60 shrink-0">
              <HeaderSearch variant="inline" />
            </div>

            <button
              type="button"
              onClick={() => setMobileSearchOpen((prev) => !prev)}
              aria-label="Search flowers and gifts"
              aria-expanded={mobileSearchOpen}
              className="md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full text-botanical hover:bg-blush/50 transition-transform active:scale-95"
            >
              <Search className="w-5 h-5" />
            </button>

            <Link
              href="/account"
              aria-label="Customer account"
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full text-botanical hover:bg-blush/50 transition-transform active:scale-95 shrink-0"
            >
              <User className="w-5 h-5" />
            </Link>

            <Link
              href="/wishlist"
              aria-label={`Wishlist (${wishlist.length} saved)`}
              className="relative inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full text-botanical hover:bg-blush/50 transition-transform active:scale-95 shrink-0"
            >
              <Heart className="w-5 h-5" />
              {wishlist.length > 0 && (
                <span className="absolute top-1.5 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-deep text-white text-[11px] font-semibold flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link
              href="/cart"
              aria-label={`Shopping bag (${cartCount} items)`}
              className="relative inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full bg-cream border border-beige-border text-botanical hover:bg-blush/60 transition-transform active:scale-95 shrink-0"
            >
              <ShoppingBag className="w-5 h-5" />
              <motion.span
                key={cartCount}
                animate={cartPulse ? { scale: [1, 1.35, 1] } : { scale: 1 }}
                transition={{ duration: 0.35 }}
                className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 rounded-full bg-botanical text-white text-[11px] font-semibold flex items-center justify-center shadow-sm"
              >
                {cartCount}
              </motion.span>
            </Link>
          </div>
        </div>

        {/* Mobile Live Search Bar */}
        <AnimatePresence>
          {mobileSearchOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="md:hidden border-t border-beige-border bg-cream/98 px-4 py-3 shadow-soft"
            >
              <HeaderSearch
                variant="mobile"
                autoFocus
                onClose={() => setMobileSearchOpen(false)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Touch Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-botanical/20 backdrop-blur-sm lg:hidden"
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.05, 0.9, 0.1, 1] }}
              className="h-full w-[85%] max-w-sm bg-cream border-r border-beige-border p-6 flex flex-col justify-between overflow-y-auto"
              aria-label="Mobile menu"
            >
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-beige-border">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/brand/petal-stem-logo-transparent.webp"
                    alt="Petal & Stem"
                    className="h-12 w-auto object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation menu"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-botanical hover:bg-beige-soft"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="mt-5 flex flex-col gap-1">
                  {[
                    ...NAV_LINKS,
                    { href: '/custom-orders', label: 'Create Your Bouquet' },
                    { href: '/track-order', label: 'Track Order' },
                    { href: '/gallery', label: 'Event Gallery' },
                    { href: '/faq', label: 'FAQ' },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="min-h-[44px] flex items-center px-3 rounded-xl text-base font-medium text-botanical-charcoal hover:bg-blush/50 hover:text-botanical transition-colors"
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>
              </div>

              <div className="pt-4 border-t border-beige-border text-xs text-botanical-charcoal/80 space-y-1">
                <p className="font-semibold text-botanical">Same-day delivery before 2:00 PM IST</p>
                <p>Daily 9:00 AM – 9:00 PM · Indiranagar Studio</p>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live Toast Feedback */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-50 max-w-sm rounded-2xl bg-white border border-sage/60 shadow-lift px-4 py-3 flex items-center gap-3"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-botanical shrink-0" />
            <p className="text-sm text-botanical-charcoal font-medium">{toastMessage}</p>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="text-botanical/70 hover:text-botanical p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
