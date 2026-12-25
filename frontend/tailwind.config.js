const leaf = { 50: '#EAF4EE', 100: '#D3E8DB', 200: '#A9D2B9', 300: '#7DBB95', 400: '#4FA072', 500: '#2B8355', 600: '#1C6B43', 700: '#14593B', 800: '#0F452E', 900: '#0A3120', 950: '#062015' };
const beetroot = { 50: '#FCEEF4', 100: '#F9DCE7', 200: '#F2B5CD', 300: '#EE8FB3', 400: '#E0608F', 500: '#C23A70', 600: '#A81E57', 700: '#8A1747', 800: '#6C1238', 900: '#4E0D29', 950: '#32081A' };
const steel = { 50: '#E9EEEC', 100: '#DFE7E3', 200: '#CBD6D0', 300: '#AFC0B7', 400: '#73897D', 500: '#5D7468', 600: '#465B50', 700: '#33463C', 800: '#1B3328', 900: '#10241B', 950: '#0A1912' };

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Astryx theme tokens (src/theme/nutrigenieTheme.mjs); these follow light and dark mode.
        ink: 'var(--color-text-primary)',
        'ink-soft': 'var(--color-text-secondary)',
        line: 'var(--color-border)',
        accent: { DEFAULT: 'var(--color-accent)', on: 'var(--color-on-accent)', ...leaf },
        page: 'var(--color-background-body)',
        card: 'var(--color-background-card)',
        muted: 'var(--color-background-muted)',
        turmeric: '#F5BE2E',
        beetroot,
        leaf,
        // Tailwind's own names, recolored so the pages not yet rebuilt match the theme.
        brand: leaf,
        primary: leaf,
        cyan: leaf,
        teal: leaf,
        emerald: leaf,
        indigo: beetroot,
        purple: beetroot,
        slate: steel,
        violet: beetroot,
        nutrition: leaf,
      },
      fontSize: {
        'display': ['3.5rem', { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '800' }],
        'heading-xl': ['2.5rem', { lineHeight: '1.2', letterSpacing: '-0.02em', fontWeight: '700' }],
        'heading-lg': ['2rem', { lineHeight: '1.25', letterSpacing: '-0.01em', fontWeight: '700' }],
        'heading-md': ['1.5rem', { lineHeight: '1.3', fontWeight: '600' }],
        'body-lg': ['1.125rem', { lineHeight: '1.6' }],
        'body': ['1rem', { lineHeight: '1.5' }],
        'caption': ['0.875rem', { lineHeight: '1.4' }],
      },
      spacing: {
        '4.5': '1.125rem',
        '18': '4.5rem',
        '22': '5.5rem',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      boxShadow: {
        'glow-brand': '0 0 25px -5px rgba(20, 89, 59, 0.3)',
        'glow-accent': '0 0 25px -5px rgba(20, 89, 59, 0.3)',
        'glow-purple': '0 0 25px -5px rgba(168, 30, 87, 0.3)',
        'glass-dark': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        'glass-light': '0 8px 30px 0 rgba(0, 0, 0, 0.06)',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'pulse-subtle': 'pulseSubtle 3s infinite ease-in-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.8' },
        },
      },
    },
  },
  plugins: [],
}
