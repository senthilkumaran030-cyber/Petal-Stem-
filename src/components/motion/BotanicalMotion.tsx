'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';

const PETAL_EASE = [0.05, 0.9, 0.1, 1] as const;

export function WordReveal({
  text,
  className = '',
  as: Tag = 'h1',
}: {
  text: string;
  className?: string;
  as?: 'h1' | 'h2' | 'h3';
}) {
  const reduced = useReducedMotion();
  const words = text.split(' ');

  if (reduced) {
    return <Tag className={className}>{text}</Tag>;
  }

  return (
    <Tag className={className} aria-label={text}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-bottom pb-[0.12em] -mb-[0.12em] mr-[0.26em]">
          <motion.span
            className="inline-block will-change-transform"
            initial={{ opacity: 0, y: '105%' }}
            animate={{ opacity: 1, y: '0%' }}
            transition={{
              duration: 0.95,
              delay: idx * 0.08,
              ease: PETAL_EASE,
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

export function LetterReveal({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={className} aria-label={text}>
      {[...text].map((ch, idx) => (
        <span key={`${ch}-${idx}`} className="inline-block overflow-hidden align-bottom">
          <motion.span
            className="inline-block will-change-transform"
            initial={{ opacity: 0, x: '-100%' }}
            whileInView={{ opacity: 1, x: '0%' }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{
              duration: 0.85,
              delay: idx * 0.045,
              ease: PETAL_EASE,
            }}
          >
            {ch === ' ' ? '\u00A0' : ch}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

export function SectionReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.7, delay, ease: PETAL_EASE }}
    >
      {children}
    </motion.div>
  );
}

export function ParallaxHeroMedia({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [0, 36]);

  return (
    <div ref={ref} className={className}>
      <motion.div style={reduced ? undefined : { y }} className="h-full w-full will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}

const PETAL_SPECS = [
  { left: '8%', size: 16, duration: '13s', delay: '0s', fill: '#F8DCE7' },
  { left: '19%', size: 12, duration: '16s', delay: '2.5s', fill: '#ECA1BA' },
  { left: '31%', size: 18, duration: '14s', delay: '5s', fill: '#F8DCE7' },
  { left: '46%', size: 13, duration: '17s', delay: '1.2s', fill: '#F2C0D4' },
  { left: '58%', size: 15, duration: '15s', delay: '4s', fill: '#F8DCE7' },
  { left: '72%', size: 11, duration: '13.5s', delay: '6.5s', fill: '#ECA1BA' },
  { left: '84%', size: 17, duration: '16.5s', delay: '3s', fill: '#F8DCE7' },
  { left: '92%', size: 13, duration: '14.5s', delay: '7s', fill: '#F2C0D4' },
];

export function FloatingPetalsLayer() {
  const reduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        setInView(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (reduced) return null;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${inView ? '' : 'floating-petals-paused'}`}
    >
      {PETAL_SPECS.map((p, idx) => (
        <svg
          key={idx}
          width={p.size}
          height={p.size * 1.3}
          viewBox="0 0 20 26"
          className="floating-petal absolute -top-8"
          style={
            {
              left: p.left,
              '--petal-duration': p.duration,
              '--petal-delay': p.delay,
            } as React.CSSProperties
          }
        >
          <path
            d="M10 1C15 6 18 12 16 19C14.5 23.5 11.8 25 10 25C8.2 25 5.5 23.5 4 19C2 12 5 6 10 1Z"
            fill={p.fill}
            fillOpacity="0.72"
          />
        </svg>
      ))}
    </div>
  );
}

export function PetalSkeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded-card bg-beige-soft/75 border border-beige-border ${className}`} aria-hidden="true" />
  );
}
