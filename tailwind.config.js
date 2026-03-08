/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: 'var(--color-primary)', // deep forest green #2D5A3D
          foreground: 'var(--color-primary-foreground)', // white
        },
        secondary: {
          DEFAULT: 'var(--color-secondary)', // saddle brown #8B4513
          foreground: 'var(--color-secondary-foreground)', // white
        },
        accent: {
          DEFAULT: 'var(--color-accent)', // warm gold #D4A574
          foreground: 'var(--color-accent-foreground)', // gray-900
        },
        background: 'var(--color-background)', // warm off-white #FAFAF9
        foreground: 'var(--color-foreground)', // gray-900 #1A1A1A
        card: {
          DEFAULT: 'var(--color-card)', // white
          foreground: 'var(--color-card-foreground)', // gray-800
        },
        popover: {
          DEFAULT: 'var(--color-popover)', // white
          foreground: 'var(--color-popover-foreground)', // gray-800
        },
        muted: {
          DEFAULT: 'var(--color-muted)', // gray-100 warm
          foreground: 'var(--color-muted-foreground)', // gray-500
        },
        border: 'var(--color-border)', // primary tinted border
        input: 'var(--color-input)', // white
        ring: 'var(--color-ring)', // green-800
        success: {
          DEFAULT: 'var(--color-success)', // green-500
          foreground: 'var(--color-success-foreground)', // white
        },
        warning: {
          DEFAULT: 'var(--color-warning)', // amber-500
          foreground: 'var(--color-warning-foreground)', // gray-900
        },
        error: {
          DEFAULT: 'var(--color-error)', // red-600
          foreground: 'var(--color-error-foreground)', // white
        },
        destructive: {
          DEFAULT: 'var(--color-destructive)', // red-600
          foreground: 'var(--color-destructive-foreground)', // white
        },
      },
      fontFamily: {
        heading: ['Crimson Text', 'serif'],
        body: ['Source Sans 3', 'sans-serif'],
        caption: ['Inter Tight', 'sans-serif'],
        data: ['JetBrains Mono', 'monospace'],
        sans: ['Source Sans 3', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      fontSize: {
        'display': ['2.25rem', { lineHeight: '1.2' }],
        'h2': ['1.875rem', { lineHeight: '1.25' }],
        'h3': ['1.5rem', { lineHeight: '1.3' }],
        'h4': ['1.25rem', { lineHeight: '1.4' }],
        'h5': ['1.125rem', { lineHeight: '1.5' }],
        'caption': ['0.875rem', { lineHeight: '1.4', letterSpacing: '0.025em' }],
      },
      spacing: {
        '1.5': '6px',
        '3': '12px',
        '4': '16px',
        '6': '24px',
        '8': '32px',
        '12': '48px',
        '16': '64px',
        '20': '80px',
        '28': '112px',
      },
      borderRadius: {
        'sm': '6px',
        'md': '12px',
        'lg': '16px',
        'xl': '20px',
        DEFAULT: '12px',
      },
      boxShadow: {
        'brand-sm': '0 1px 3px rgba(45, 90, 61, 0.08)',
        'brand-md': '0 4px 6px rgba(45, 90, 61, 0.10)',
        'brand-lg': '0 8px 16px rgba(45, 90, 61, 0.12)',
        'brand-xl': '0 20px 40px -8px rgba(45, 90, 61, 0.16)',
        'dark-glow': '0 4px 16px rgba(212, 165, 116, 0.15)',
      },
      transitionTimingFunction: {
        'natural': 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
        'bounce-soft': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      transitionDuration: {
        'default': '250ms',
      },
      zIndex: {
        'navigation': '100',
        'dropdown': '50',
        'modal': '200',
        'toast': '300',
        'chat': '250',
        'notification': '150',
      },
      maxWidth: {
        'content': '1200px',
        'measure': '70ch',
      },
      minHeight: {
        'touch': '44px',
      },
      minWidth: {
        'touch': '44px',
      },
    },
  },
  plugins: [],
  safelist: [
    'backdrop-blur-[16px]',
    'backdrop-blur-[8px]',
    'bg-[rgba(248,248,251,0.85)]',
    'bg-[rgba(15,20,40,0.82)]',
    'bg-[rgba(99,102,241,0.12)]',
    'bg-[rgba(129,140,248,0.15)]',
    'bg-[rgba(99,102,241,0.10)]',
    'bg-[rgba(0,0,0,0.04)]',
    'border-[rgba(0,0,0,0.07)]',
    'border-[rgba(255,255,255,0.06)]',
    'border-[rgba(99,102,241,0.20)]',
    'border-[rgba(129,140,248,0.18)]',
    'opacity-[45%]',
    'rounded-[10px]',
    'rounded-[12px]',
    'h-[3px]',
    'z-[100]',
    'duration-[250ms]',
    'ease-[cubic-bezier(0.25,0.46,0.45,0.94)]',
  ],
};