/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: 'rgb(var(--c-primary) / <alpha-value>)',
        'primary-fg': 'rgb(var(--c-primary-fg) / <alpha-value>)',
        accent: 'rgb(var(--c-accent) / <alpha-value>)',
        'accent-fg': 'rgb(var(--c-accent-fg) / <alpha-value>)',
        bg: 'rgb(var(--c-bg) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        'surface-2': 'rgb(var(--c-surface-2) / <alpha-value>)',
        fg: 'rgb(var(--c-fg) / <alpha-value>)',
        muted: 'rgb(var(--c-muted) / <alpha-value>)',
        border: 'rgb(var(--c-border) / <alpha-value>)',
        // DR severity scale (DESIGN_SYSTEM.md)
        healthy: 'rgb(var(--c-healthy) / <alpha-value>)',
        mild: 'rgb(var(--c-mild) / <alpha-value>)',
        moderate: 'rgb(var(--c-moderate) / <alpha-value>)',
        severe: 'rgb(var(--c-severe) / <alpha-value>)',
        proliferative: 'rgb(var(--c-proliferative) / <alpha-value>)',
        success: 'rgb(var(--c-success) / <alpha-value>)',
        warning: 'rgb(var(--c-warning) / <alpha-value>)',
        danger: 'rgb(var(--c-danger) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'Menlo', 'monospace'],
        'instrument-serif': ['"Instrument Serif"', 'Georgia', 'serif'],
        display: ['"Archivo Black"', '"Inter"', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        fadeSlideIn: {
          from: { opacity: '0', transform: 'translateY(20px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        marqueeScroll: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        // staggered entrance used by responsive-hero-banner.tsx
        'fade-slide-in-1': 'fadeSlideIn 0.6s ease-out 0.05s both',
        'fade-slide-in-2': 'fadeSlideIn 0.6s ease-out 0.15s both',
        'fade-slide-in-3': 'fadeSlideIn 0.6s ease-out 0.25s both',
        'fade-slide-in-4': 'fadeSlideIn 0.6s ease-out 0.35s both',
        // headline stats carousel in StatsWall — continuous edge-to-edge loop
        'marquee-scroll': 'marqueeScroll 26s linear infinite',
      },
      borderRadius: {
        sm: '8px',
        md: '12px',
        lg: '18px',
      },
      boxShadow: {
        card: '0 2px 10px rgb(15 23 42 / 0.06)',
        panel: '0 1px 2px rgb(15 23 42 / 0.04), 0 16px 40px -16px rgb(15 23 42 / 0.18)',
      },
    },
  },
  plugins: [],
}
