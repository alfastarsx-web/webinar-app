/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#eaeef7',
        surface: 'rgba(255,255,255,0.62)',
        surface2: 'rgba(255,255,255,0.85)',
        border: 'rgba(15,23,42,0.08)',
        primary: '#6d5efc',
        primaryHover: '#5b4de8',
        live: '#ef4444',
        muted: '#64748b',
        ink: '#1e293b',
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
        // Diqqat tortuvchi: bounce + glow birga
        ctaAttn: {
          '0%, 100%': {
            transform: 'translateY(0)',
            boxShadow: '0 6px 16px -6px rgba(109,94,252,0.5)',
          },
          '15%': { transform: 'translateY(-5px)' },
          '30%': { transform: 'translateY(0)' },
          '45%': { transform: 'translateY(-2px)' },
          '60%': {
            transform: 'translateY(0)',
            boxShadow: '0 10px 26px 2px rgba(109,94,252,0.55)',
          },
        },
        // Gorizontal "qum kamayish" — timer/progress-down
        deplete: {
          from: { transform: 'scaleX(1)' },
          to: { transform: 'scaleX(0)' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        pulseLive: 'pulseLive 1.4s ease-in-out infinite',
        ctaGlow: 'ctaGlow 2s ease-in-out infinite',
        ctaAttn: 'ctaAttn 2.2s ease-in-out infinite',
        deplete: 'deplete 10s linear infinite',
        slideUp: 'slideUp 0.18s ease-out',
      },
    },
  },
  plugins: [],
};
