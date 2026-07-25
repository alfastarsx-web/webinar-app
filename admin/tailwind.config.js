/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0b0c12',
        surface: 'rgba(255,255,255,0.05)',
        surface2: 'rgba(255,255,255,0.08)',
        border: 'rgba(255,255,255,0.1)',
        primary: '#7c6cff',
        primaryHover: '#6a58f5',
        live: '#ff5a5a',
        success: '#34d399',
        warning: '#fbbf24',
        muted: '#9a9aad',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      keyframes: {
        pulseLive: { '0%,100%': { opacity: '1' }, '50%': { opacity: '0.35' } },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        pulseLive: 'pulseLive 1.4s ease-in-out infinite',
        slideUp: 'slideUp 0.16s ease-out',
      },
    },
  },
  plugins: [],
};
