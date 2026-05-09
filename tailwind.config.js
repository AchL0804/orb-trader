/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          900: '#0a0e27',
          800: '#11163a',
          700: '#16213e'
        },
        accent: {
          DEFAULT: '#2563eb',
          fg: '#dbeafe'
        },
        ok: '#10b981',
        warn: '#f59e0b',
        bad: '#ef4444'
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          'SF Pro Text',
          'Segoe UI',
          'Helvetica Neue',
          'Arial',
          'sans-serif'
        ],
        mono: ['SF Mono', 'Menlo', 'Consolas', 'monospace']
      },
      animation: {
        pulseFast: 'pulse 0.9s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        toastPop: 'toastPop 0.22s ease-out'
      },
      keyframes: {
        toastPop: {
          '0%': { opacity: 0, transform: 'scale(0.85)' },
          '100%': { opacity: 1, transform: 'scale(1)' }
        }
      }
    }
  },
  plugins: []
};
