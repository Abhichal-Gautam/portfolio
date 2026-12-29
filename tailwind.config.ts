import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    container: { center: true, padding: { DEFAULT: '1.25rem', lg: '2rem' }, screens: { '2xl': '1200px' } },
    extend: {
      colors: {
        ink: { 950: '#080A0E', 900: '#0A0C10', 850: '#0E1116', 800: '#12161D', 700: '#1A2029', 600: '#242B36' },
        paper: { 50: '#FBFBF9', 100: '#F5F5F1', 200: '#E9E8E2', 300: '#D8D7CF' },
        accent: { DEFAULT: 'rgb(var(--accent) / <alpha-value>)', soft: 'rgb(var(--accent) / 0.12)', ink: 'rgb(var(--accent-ink) / <alpha-value>)' },
        muted: 'rgb(var(--muted) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      fontSize: {
        display: ['clamp(2.5rem, 7vw, 5.25rem)', { lineHeight: '0.98', letterSpacing: '-0.035em' }],
        h2: ['clamp(1.75rem, 3.4vw, 2.75rem)', { lineHeight: '1.06', letterSpacing: '-0.025em' }],
        h3: ['clamp(1.15rem, 1.8vw, 1.5rem)', { lineHeight: '1.2', letterSpacing: '-0.015em' }],
      },
      borderRadius: { xl: '0.9rem', '2xl': '1.25rem', '3xl': '1.75rem' },
      boxShadow: {
        card: '0 1px 0 0 rgb(var(--line) / 0.9), 0 18px 40px -28px rgb(0 0 0 / 0.55)',
        glow: '0 0 0 1px rgb(var(--accent) / 0.35), 0 20px 60px -25px rgb(var(--accent) / 0.45)',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(14px)' }, '100%': { opacity: '1', transform: 'none' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        'pulse-ring': { '0%': { transform: 'scale(0.8)', opacity: '0.7' }, '100%': { transform: 'scale(2.2)', opacity: '0' } },
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
      },
      animation: {
        'fade-up': 'fade-up 0.7s cubic-bezier(0.16,1,0.3,1) both',
        shimmer: 'shimmer 2.2s infinite',
        'pulse-ring': 'pulse-ring 2.4s ease-out infinite',
        marquee: 'marquee 38s linear infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
