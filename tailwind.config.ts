import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        blush: {
          DEFAULT: '#F8DCE7',
          50: '#FDF4F8',
          100: '#F8DCE7',
          200: '#F2C0D4',
        },
        rose: {
          soft: '#ECA1BA',
          deep: '#C45E82', // Accessible rose accent for badges/icons where needed
        },
        sage: {
          DEFAULT: '#A8B99A',
          soft: '#DDE5D6',
          muted: '#7B906B',
        },
        botanical: {
          DEFAULT: '#355B43',
          deep: '#355B43',
          charcoal: '#23382B',
          hover: '#294834',
        },
        cream: {
          DEFAULT: '#FFF9F1',
          warm: '#FFF9F1',
          soft: '#F4EDE3',
        },
        beige: {
          soft: '#F4EDE3',
          border: '#E5DDD1',
        },
        grey: {
          light: '#F5F5F2',
        },
      },
      fontFamily: {
        serif: ['var(--font-playfair)', 'Georgia', 'serif'],
        display: ['var(--font-cormorant)', 'var(--font-playfair)', 'Georgia', 'serif'],
        sans: ['var(--font-dm-sans)', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'hero': ['clamp(2.4rem, 5vw, 4.25rem)', { lineHeight: '1.08', letterSpacing: '-0.02em' }],
        'display-lg': ['clamp(1.9rem, 3.4vw, 2.9rem)', { lineHeight: '1.15', letterSpacing: '-0.015em' }],
        'display-md': ['clamp(1.45rem, 2.4vw, 2rem)', { lineHeight: '1.22', letterSpacing: '-0.01em' }],
        'body-lg': ['1.0625rem', { lineHeight: '1.65' }],
        'body': ['0.9375rem', { lineHeight: '1.65' }],
        'caption': ['0.8125rem', { lineHeight: '1.45' }],
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        'section': '5.5rem',
        'section-sm': '3.5rem',
      },
      borderRadius: {
        'botanical': '1.25rem',
        'card': '1.5rem',
        'pill': '9999px',
      },
      boxShadow: {
        'soft': '0 10px 30px -12px rgba(53, 91, 67, 0.10)',
        'lift': '0 18px 42px -14px rgba(53, 91, 67, 0.16)',
        'nav': '0 4px 24px -6px rgba(53, 91, 67, 0.08)',
      },
      transitionTimingFunction: {
        'petal': 'cubic-bezier(0.05, 0.9, 0.1, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
