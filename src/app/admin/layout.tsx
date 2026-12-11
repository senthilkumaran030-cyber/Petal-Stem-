import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Staff Studio Admin | Petal & Stem',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-cream text-botanical-charcoal">{children}</div>;
}
