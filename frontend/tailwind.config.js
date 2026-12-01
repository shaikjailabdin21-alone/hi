/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#111827',
          navy: '#101A35',
          purple: '#7548F5',
          cyan: '#20D9F2',
          bg: '#080D1B',
          card: '#151D32',
          text: '#F8FAFC',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        serif: ['Merriweather', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 40px -10px rgba(117, 72, 245, 0.45)',
        cyanGlow: '0 0 32px -10px rgba(32, 217, 242, 0.4)',
        paper: '0 20px 60px -15px rgba(2, 6, 23, 0.55)',
      },
    },
  },
  plugins: [],
};
