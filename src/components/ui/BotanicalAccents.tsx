import React from 'react';

export function BotanicalDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-4 my-2 ${className}`} aria-hidden="true">
      <span className="h-px w-16 sm:w-28 bg-sage/60" />
      <svg width="28" height="20" viewBox="0 0 28 20" fill="none" className="text-botanical/70 shrink-0">
        <path
          d="M14 18C14 11 10 5 3 3C4 10 8 15 14 18Z"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M14 18C14 11 18 5 25 3C24 10 20 15 14 18Z"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="14" cy="4" r="1.5" fill="#ECA1BA" />
      </svg>
      <span className="h-px w-16 sm:w-28 bg-sage/60" />
    </div>
  );
}

export function BotanicalCornerAccent({ className = '' }: { className?: string }) {
  return (
    <svg
      width="84"
      height="84"
      viewBox="0 0 84 84"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none text-sage/60 ${className}`}
    >
      <path
        d="M6 76C12 46 34 22 72 10"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M22 48C14 40 13 30 18 22C26 26 29 36 22 48Z"
        stroke="currentColor"
        strokeWidth="1.1"
        fill="#F8DCE7"
        fillOpacity="0.45"
      />
      <path
        d="M42 29C39 20 43 11 52 8C55 16 51 24 42 29Z"
        stroke="currentColor"
        strokeWidth="1.1"
        fill="#DDE5D6"
        fillOpacity="0.45"
      />
    </svg>
  );
}

export function NeutralPhotoPlaceholder({
  label,
  className = '',
}: {
  label?: string | null;
  className?: string;
}) {
  return (
    <div
      className={`relative flex flex-col items-center justify-center bg-gradient-to-br from-cream via-beige-soft to-blush-50 border border-beige-border text-center p-6 ${className}`}
    >
      <svg
        width="56"
        height="56"
        viewBox="0 0 56 56"
        fill="none"
        aria-hidden="true"
        className="mb-3 text-botanical/65"
      >
        <circle cx="28" cy="28" r="24" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
        <path
          d="M28 40V22M28 22C28 16 22 13 18 15C18 20 22 24 28 22ZM28 24C28 18 34 15 38 17C38 22 34 26 28 24Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <p className="font-serif text-sm text-botanical font-medium">Studio Photography Pending</p>
      <p className="mt-1 text-xs text-botanical-charcoal/75 max-w-[220px]">
        {label || 'Neutral placeholder — client photo to be supplied'}
      </p>
    </div>
  );
}
