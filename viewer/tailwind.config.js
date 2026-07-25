/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0d0f16',
        surface: 'rgba(255,255,255,0.05)',
        surface2: 'rgba(255,255,255,0.08)',
        border: 'rgba(255,255,255,0.1)',
        primary: '#7c6cff',
        primaryHover: '#6a58f5',
        live: '#ff5a5a',
        muted: '#9a9aad',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      keyframes: {
        pulseLive: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.35' },
        },
        ctaGlow: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(109,94,252,0.5)' },
          '50%': { boxShadow: '0 0 22px 4px rgba(109,94,252,0.55)' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        pulseLive: 'pulseLive 1.4s ease-in-out infinite',
        ctaGlow: 'ctaGlow 2s ease-in-out infinite',
        slideUp: 'slideUp 0.18s ease-out',
      },
    },
  },
  plugins: [],
};
