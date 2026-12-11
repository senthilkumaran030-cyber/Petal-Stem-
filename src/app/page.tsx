import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarHeart,
  Clock,
  Flower2,
  Gift,
  HeartHandshake,
  Instagram,
  Repeat,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { db } from '@/lib/db';
import {
  FloatingPetalsLayer,
  ParallaxHeroMedia,
  SectionReveal,
  WordReveal,
} from '@/components/motion/BotanicalMotion';
import {
  BotanicalCornerAccent,
  BotanicalDivider,
  NeutralPhotoPlaceholder,
} from '@/components/ui/BotanicalAccents';
import { ResponsiveFlowerImage } from '@/components/ui/ResponsiveFlowerImage';
import { ProductCard } from '@/components/shop/ProductCard';
import { NewsletterSignup } from '@/components/home/NewsletterSignup';

export const dynamic = 'force-dynamic';

const CATEGORY_PREVIEW_IMAGES: Record<string, string | null> = {
  'fresh-bouquets': 'blush-pink-peony-bouquet-01',
  'single-stems': 'pink-white-oriental-lilies-01',
  'wedding-flowers': 'indian-palace-rose-mandap-01',
  'event-flowers': 'pink-lotus-pond-bloom-01',
  'potted-plants': 'magenta-phalaenopsis-orchid-01',
  'gift-add-ons': null,
  chocolates: null,
  'greeting-cards': null,
  'decorative-vases': 'decorative-glass-vases-01',
};

const OCCASIONS = [
  {
    name: 'Birthday',
    tagline: 'Sunlit blooms & cheerful gerberas',
    image: 'sunflower-newsprint-bouquet-01',
    href: '/shop?occasion=Birthday',
  },
  {
    name: 'Anniversary',
    tagline: 'Romantic peonies & crimson roses',
    image: 'red-rose-bouquet-01',
    href: '/shop?occasion=Anniversary',
  },
  {
    name: 'Sympathy',
    tagline: 'Gentle whites & serene hydrangeas',
    image: 'white-daisy-gypsophila-bouquet-01',
    href: '/shop?occasion=Sympathy',
  },
  {
    name: 'Wedding',
    tagline: 'Heritage mandaps, varmalas & bridal posies',
    image: 'indian-palace-rose-mandap-01',
    href: '/shop?occasion=Wedding',
  },
];

const GALLERY_GRID = [
  { slug: 'blush-pink-peony-bouquet-01', alt: 'Blush pink peonies arranged in morning light', label: 'Peony Season' },
  { slug: 'indian-palace-rose-mandap-01', alt: 'Heritage Indian wedding mandap in red roses', label: 'Heritage Mandap' },
  { slug: 'peach-dahlia-blooms-01', alt: 'Warm apricot dahlias in soft sunlight', label: 'Apricot Dahlias' },
  { slug: 'pink-lotus-bud-bundles-01', alt: 'Folded pink lotus buds wrapped in lotus leaves', label: 'Festive Lotuses' },
  { slug: 'white-narcissus-paper-bouquet-01', alt: 'White and yellow narcissus bouquet in cotton wrap', label: 'Morning Wrap' },
  { slug: 'blue-hydrangea-bloom-01', alt: 'Pastel blue hydrangea with green leaves', label: 'Garden Hydrangea' },
];

const HOME_EXCLUDED_CATEGORIES = new Set(['gift-add-ons', 'chocolates', 'greeting-cards']);

export default function HomePage() {
  const categories = db
    .listCategories()
    .filter((c) => !HOME_EXCLUDED_CATEGORIES.has(c.slug));
  const products = db.listProducts();
  const reviews = db.listReviews().slice(0, 4);

  const bestsellers = products.filter((p) => p.is_bestseller).slice(0, 4);
  const seasonal = products.filter((p) => p.is_seasonal).slice(0, 4);

  return (
    <div className="bg-cream">
      {/* 1. HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-cream via-blush-50 to-beige-soft border-b border-beige-border">
        <FloatingPetalsLayer />
        <BotanicalCornerAccent className="absolute top-2 left-2 opacity-60" />
        <BotanicalCornerAccent className="absolute bottom-2 right-2 rotate-180 opacity-60" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-pill bg-white/90 border border-rose-soft/60 text-xs font-semibold text-botanical shadow-sm">
                <Clock className="w-3.5 h-3.5 text-rose-deep" />
                Same-Day Delivery Before 2:00 PM IST · Handcrafted Daily
              </span>

              <WordReveal
                as="h1"
                text="Flowers That Make Every Moment Bloom."
                className="font-serif text-hero font-medium text-botanical tracking-tight"
              />

              <p className="text-base sm:text-body-lg text-botanical-charcoal/90 max-w-xl leading-relaxed">
                Thoughtfully arranged blooms, handcrafted with love to make your special moments unforgettable.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  href="/shop"
                  className="min-h-[48px] px-7 rounded-pill bg-botanical text-white text-sm sm:text-base font-medium inline-flex items-center gap-2 shadow-soft hover:bg-botanical-hover transition-all active:scale-95"
                >
                  Shop Flowers
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/custom-orders"
                  className="min-h-[48px] px-7 rounded-pill bg-white border border-botanical/30 text-botanical text-sm sm:text-base font-medium inline-flex items-center gap-2 hover:bg-blush/50 transition-all active:scale-95"
                >
                  Create Your Bouquet
                </Link>
              </div>

              <div className="pt-4 grid grid-cols-3 gap-4 border-t border-beige-border/80 text-xs sm:text-sm">
                <div>
                  <p className="font-serif font-semibold text-botanical text-base sm:text-lg">6 Years</p>
                  <p className="text-botanical-charcoal/75">Neighbourhood Florist</p>
                </div>
                <div>
                  <p className="font-serif font-semibold text-botanical text-base sm:text-lg">2:00 PM IST</p>
                  <p className="text-botanical-charcoal/75">Same-Day Cutoff</p>
                </div>
                <div>
                  <p className="font-serif font-semibold text-botanical text-base sm:text-lg">Hand-Tied</p>
                  <p className="text-botanical-charcoal/75">Zero Generic Boxes</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <ParallaxHeroMedia className="relative">
                <div className="relative rounded-[2rem] overflow-hidden border border-beige-border shadow-lift bg-white p-2.5 sm:p-3">
                  <div className="aspect-[3/2] rounded-[1.5rem] overflow-hidden">
                    <ResponsiveFlowerImage
                      imageSlug="blush-pink-peony-bouquet-01"
                      alt="Blush pink peony bouquet arranged in soft morning sunlight"
                      priority
                      width={1200}
                      height={800}
                      sizes="(max-width: 1024px) 94vw, 48vw"
                      className="h-full w-full"
                    />
                  </div>
                  <div className="mt-3 px-2 pb-1 flex items-center justify-between text-xs sm:text-sm text-botanical-charcoal/85">
                    <span className="font-serif italic text-botanical">Signature Edit · Blush Peony Cloud</span>
                    <Link href="/products/blush-peony-cloud" className="font-medium text-botanical underline underline-offset-4">
                      View Bouquet
                    </Link>
                  </div>
                </div>
              </ParallaxHeroMedia>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SHOP BY CATEGORY */}
      <section className="py-16 sm:py-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-botanical/75">Curated Collections</p>
              <h2 className="mt-1 font-serif text-display-lg text-botanical">Shop by Category</h2>
            </div>
            <Link href="/shop" className="link-underline text-sm font-medium text-botanical">
              Browse all categories →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
            {categories.map((cat) => {
              const previewSlug = CATEGORY_PREVIEW_IMAGES[cat.slug];
              return (
                <Link
                  key={cat.id}
                  href={`/category/${cat.slug}`}
                  className="group rounded-card bg-white border border-beige-border p-3 shadow-soft hover:shadow-lift hover:-translate-y-1 transition-all duration-300"
                >
                  <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-beige-soft">
                    {previewSlug ? (
                      <ResponsiveFlowerImage
                        imageSlug={previewSlug}
                        alt={cat.name}
                        className="h-full w-full"
                        imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <NeutralPhotoPlaceholder label={cat.name} className="h-full w-full !p-3" />
                    )}
                  </div>
                  <h3 className="mt-3 font-serif text-base font-medium text-botanical group-hover:underline decoration-rose-soft">
                    {cat.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-botanical-charcoal/75 line-clamp-2">{cat.description}</p>
                </Link>
              );
            })}
          </div>
        </SectionReveal>
      </section>

      <BotanicalDivider />

      {/* 3. BESTSELLING BOUQUETS */}
      <section className="py-14 sm:py-18 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-botanical/75">Most Loved</p>
              <h2 className="mt-1 font-serif text-display-lg text-botanical">Bestselling Bouquets</h2>
            </div>
            <Link href="/shop?bestseller=true" className="link-underline text-sm font-medium text-botanical">
              View all bestsellers →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {bestsellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </SectionReveal>
      </section>

      {/* 4. SEASONAL COLLECTION */}
      <section className="py-16 sm:py-20 bg-white border-y border-beige-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionReveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-botanical/75">Fresh Harvest</p>
                <h2 className="mt-1 font-serif text-display-lg text-botanical">Seasonal Collection</h2>
              </div>
              <Link href="/shop?seasonal=true" className="link-underline text-sm font-medium text-botanical">
                Explore seasonal stems →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {seasonal.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </SectionReveal>
        </div>
      </section>

      {/* 5. SHOP BY OCCASION */}
      <section className="py-16 sm:py-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionReveal>
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-botanical/75">For Every Milestone</p>
            <h2 className="mt-1 font-serif text-display-lg text-botanical">Shop by Occasion</h2>
            <p className="mt-2 text-sm sm:text-base text-botanical-charcoal/85">
              Whether celebrating a birthday, marking an anniversary, or sending quiet comfort, every stem is chosen to match the moment.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {OCCASIONS.map((occ) => (
              <Link
                key={occ.name}
                href={occ.href}
                className="group relative rounded-card overflow-hidden bg-white border border-beige-border shadow-soft hover:shadow-lift transition-all"
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <ResponsiveFlowerImage
                    imageSlug={occ.image}
                    alt={`${occ.name} flowers`}
                    className="h-full w-full"
                    imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-5">
                  <h3 className="font-serif text-xl text-botanical font-medium">{occ.name}</h3>
                  <p className="mt-1 text-sm text-botanical-charcoal/80">{occ.tagline}</p>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-botanical">
                    Shop {occ.name} <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </SectionReveal>
      </section>

      {/* 6. WEDDING & EVENT FLOWERS */}
      <section className="py-16 sm:py-20 bg-blush-50/70 border-y border-beige-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionReveal>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5">
                <div className="rounded-[2rem] overflow-hidden border border-beige-border shadow-lift bg-white p-2.5">
                  <div className="aspect-[3/4] rounded-[1.5rem] overflow-hidden">
                    <ResponsiveFlowerImage
                      imageSlug="indian-palace-rose-mandap-01"
                      alt="Indian heritage wedding courtyard mandap decorated with fresh red roses"
                      width={1200}
                      height={1800}
                      className="h-full w-full"
                    />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-5">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-pill bg-white border border-rose-soft/60 text-xs font-semibold text-botanical">
                  <CalendarHeart className="w-3.5 h-3.5 text-rose-deep" />
                  Wedding & Event Floristry
                </span>
                <h2 className="font-serif text-display-lg text-botanical">
                  Mandaps, Bridal Bouquets & Intimate Celebrations
                </h2>
                <p className="text-base text-botanical-charcoal/90 leading-relaxed">
                  From marigold haldi mornings and jasmine varmalas to courtyard rose mandaps and candlelit reception tables, Meera and our floral team design wedding flowers tailored to your venue and season.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  <div className="rounded-2xl bg-white p-4 border border-beige-border">
                    <p className="font-serif font-semibold text-botanical">Bridal & Party</p>
                    <p className="mt-1 text-xs text-botanical-charcoal/80">Hand-tied bouquets, hair venis, & boutonnieres</p>
                  </div>
                  <div className="rounded-2xl bg-white p-4 border border-beige-border">
                    <p className="font-serif font-semibold text-botanical">Mandap & Stage</p>
                    <p className="mt-1 text-xs text-botanical-charcoal/80">Fresh rose, lotus, & marigold installations</p>
                  </div>
                  <div className="rounded-2xl bg-white p-4 border border-beige-border">
                    <p className="font-serif font-semibold text-botanical">Corporate Launches</p>
                    <p className="mt-1 text-xs text-botanical-charcoal/80">Table runners, podiums, & welcome urlis</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href="/wedding-events"
                    className="min-h-[48px] px-7 rounded-pill bg-botanical text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-botanical-hover transition-colors"
                  >
                    Explore Wedding Florals
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/custom-orders?tab=Wedding%20Decoration"
                    className="min-h-[48px] px-7 rounded-pill bg-white border border-botanical/30 text-botanical text-sm font-medium inline-flex items-center gap-2 hover:bg-blush/50 transition-colors"
                  >
                    Request Wedding Quote
                  </Link>
                </div>
              </div>
            </div>
          </SectionReveal>
        </div>
      </section>

      {/* 7. PERSONALISED ARRANGEMENTS */}
      <section className="py-16 sm:py-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionReveal>
          <div className="rounded-card bg-white border border-beige-border p-8 sm:p-12 shadow-soft grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-pill bg-blush text-botanical text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Bespoke Studio Service
              </span>
              <h2 className="font-serif text-display-lg text-botanical">Personalised Arrangements, Made to Your Palette</h2>
              <p className="text-base text-botanical-charcoal/85 leading-relaxed">
                Have a specific colour mood, favourite flower, or Pinterest inspiration photo? Upload reference images, pick your budget, and our florists will craft a one-of-a-kind arrangement.
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-botanical-charcoal/85">
                <li className="flex items-center gap-2"><Flower2 className="w-4 h-4 text-botanical" /> Choose stems & colour palette</li>
                <li className="flex items-center gap-2"><Gift className="w-4 h-4 text-botanical" /> Upload up to 4 inspiration photos</li>
                <li className="flex items-center gap-2"><HeartHandshake className="w-4 h-4 text-botanical" /> Handwritten gift card included</li>
                <li className="flex items-center gap-2"><Truck className="w-4 h-4 text-botanical" /> Studio quote within 2 business hours</li>
              </ul>
              <div className="pt-2">
                <Link
                  href="/custom-orders"
                  className="min-h-[48px] px-7 rounded-pill bg-botanical text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-botanical-hover transition-colors"
                >
                  Create Your Custom Bouquet
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-card overflow-hidden border border-beige-border aspect-[4/3]">
                <ResponsiveFlowerImage
                  imageSlug="peach-dahlia-blooms-01"
                  alt="Warm peach dahlia arrangement"
                  className="h-full w-full"
                />
              </div>
            </div>
          </div>
        </SectionReveal>
      </section>

      {/* 8. SUBSCRIPTIONS */}
      <section className="py-16 sm:py-20 bg-beige-soft/70 border-y border-beige-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionReveal>
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-pill bg-white border border-beige-border text-xs font-semibold text-botanical">
                <Repeat className="w-3.5 h-3.5" />
                Recurring Freshness
              </span>
              <h2 className="mt-3 font-serif text-display-lg text-botanical">Weekly & Monthly Flower Subscriptions</h2>
              <p className="mt-2 text-sm sm:text-base text-botanical-charcoal/85">
                Keep your dining table, studio, or office reception effortlessly bright. Pause, skip a week, or cancel anytime.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
              <div className="rounded-card bg-white border border-beige-border p-7 shadow-soft flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-botanical/75">For Homes</p>
                  <h3 className="mt-1 font-serif text-2xl text-botanical">Home Fresh Weekly & Monthly</h3>
                  <p className="mt-2 text-sm text-botanical-charcoal/80">
                    Chef’s-choice seasonal stems conditioned and wrapped for effortless vase styling at home.
                  </p>
                  <p className="mt-4 text-2xl font-serif font-semibold text-botanical">
                    From ₹1,199 <span className="text-sm font-sans font-normal text-botanical-charcoal/70">/ delivery</span>
                  </p>
                </div>
                <Link
                  href="/subscriptions"
                  className="mt-6 min-h-[44px] px-6 rounded-pill bg-botanical text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-botanical-hover transition-colors"
                >
                  Choose Home Plan
                </Link>
              </div>

              <div className="rounded-card bg-white border border-beige-border p-7 shadow-soft flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-botanical/75">For Studios & Offices</p>
                  <h3 className="mt-1 font-serif text-2xl text-botanical">Studio & Reception Arrangements</h3>
                  <p className="mt-2 text-sm text-botanical-charcoal/80">
                    Tall architectural stems and orchids refreshed on schedule for boutiques, clinics, and offices.
                  </p>
                  <p className="mt-4 text-2xl font-serif font-semibold text-botanical">
                    From ₹1,399 <span className="text-sm font-sans font-normal text-botanical-charcoal/70">/ delivery</span>
                  </p>
                </div>
                <Link
                  href="/subscriptions"
                  className="mt-6 min-h-[44px] px-6 rounded-pill bg-cream border border-botanical/30 text-botanical text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-blush/50 transition-colors"
                >
                  Choose Office Plan
                </Link>
              </div>
            </div>
          </SectionReveal>
        </div>
      </section>

      {/* 9. ABOUT US */}
      <section className="py-16 sm:py-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionReveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <div className="rounded-card overflow-hidden border border-beige-border aspect-[4/5]">
                <ResponsiveFlowerImage
                  imageSlug="neighbourhood-flower-boutique-01"
                  imageDir="editorial"
                  alt="Petal and Stem neighbourhood flower boutique displaying fresh roses, hydrangeas, delphiniums, and seasonal stems in glass vases"
                  width={768}
                  height={1024}
                  sizes="(max-width: 1024px) 92vw, 40vw"
                  className="h-full w-full"
                />
              </div>
            </div>
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-botanical/75">Six Years in Bloom</p>
              <h2 className="font-serif text-display-lg text-botanical">
                Meet Meera Nair & Your Neighbourhood Flower Boutique
              </h2>
              <p className="text-base text-botanical-charcoal/90 leading-relaxed">
                For six years, Petal & Stem has been the neighbourhood flower shop families trust for early-morning market stems, surprise birthday bouquets, and intimate wedding flowers.
              </p>
              <p className="text-sm sm:text-base text-botanical-charcoal/80 leading-relaxed">
                Looking for a dependable flower shop near me for fresh flower delivery in Bengaluru? Every bouquet leaves our studio hydrated, wrapped in breathable paper, and timed to your exact delivery window.
              </p>
              <Link
                href="/about"
                className="min-h-[44px] px-6 rounded-pill bg-white border border-beige-border text-botanical text-sm font-medium inline-flex items-center gap-2 hover:bg-blush/40 transition-colors"
              >
                Read Our Story
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </SectionReveal>
      </section>

      {/* 10. TESTIMONIALS */}
      <section className="py-16 sm:py-20 bg-white border-y border-beige-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionReveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-botanical/75">Kind Words</p>
                <h2 className="mt-1 font-serif text-display-lg text-botanical">Loved by Neighbours & Brides</h2>
              </div>
              <Link href="/reviews" className="link-underline text-sm font-medium text-botanical">
                Read all reviews →
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {reviews.map((rev) => (
                <blockquote
                  key={rev.id}
                  className="rounded-card bg-cream border border-beige-border p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-1 text-botanical mb-3" aria-label={`${rev.rating} out of 5 stars`}>
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-botanical text-botanical" />
                      ))}
                    </div>
                    <p className="text-sm text-botanical-charcoal/90 leading-relaxed">“{rev.comment}”</p>
                  </div>
                  <footer className="mt-4 pt-3 border-t border-beige-border/70">
                    <p className="font-serif font-medium text-botanical text-sm">{rev.author_name}</p>
                    <p className="text-xs text-botanical-charcoal/70">{rev.occasion}</p>
                  </footer>
                </blockquote>
              ))}
            </div>
          </SectionReveal>
        </div>
      </section>

      {/* 11. INSTAGRAM GALLERY */}
      <section className="py-16 sm:py-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-botanical/75">From Our Workbench</p>
              <h2 className="mt-1 font-serif text-display-lg text-botanical">Studio Journal & Instagram</h2>
            </div>
            <Link
              href="/gallery"
              className="inline-flex items-center gap-2 text-sm font-medium text-botanical hover:underline"
            >
              <Instagram className="w-4 h-4" />
              @petalandstem.blr · View Full Gallery
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4">
            {GALLERY_GRID.map((item) => (
              <Link
                key={item.slug}
                href="/gallery"
                className="group relative aspect-square rounded-2xl overflow-hidden bg-beige-soft border border-beige-border"
              >
                <ResponsiveFlowerImage
                  imageSlug={item.slug}
                  alt={item.alt}
                  className="h-full w-full"
                  imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-white/95 via-white/75 to-transparent p-2.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <p className="text-[11px] font-medium text-botanical">{item.label}</p>
                </div>
              </Link>
            ))}
          </div>
        </SectionReveal>
      </section>

      {/* 12. NEWSLETTER */}
      <section className="pb-20 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <SectionReveal>
          <NewsletterSignup />
        </SectionReveal>
      </section>
    </div>
  );
}
