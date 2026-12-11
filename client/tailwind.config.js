/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        sage: {
          50: '#f3f7f5',
          100: '#e4ede9',
          200: '#cadbd4',
          300: '#a6c0b7',
          400: '#7da398',
          500: '#5e8b80',
          600: '#497067',
          700: '#3b5b54',
          800: '#2d4641',
          900: '#1f2f2c',
          950: '#141f1d',
        },
        ivory: {
          50: '#fbfaf7',
          100: '#f7f4ee',
          200: '#efe9de',
          300: '#e2d7c5',
        },
        terracotta: {
          100: '#f9eadb',
          200: '#f1d1b3',
          300: '#e5b183',
          400: '#d9945b',
          500: '#c87b3e',
          600: '#aa622c',
        },
      },
      boxShadow: {
        bento:
          '0 14px 32px -14px rgba(31, 47, 44, 0.16), 0 2px 6px -1px rgba(31, 47, 44, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.85)',
        pill: '0 4px 10px -3px rgba(31, 47, 44, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
        glow: '0 10px 28px -8px rgba(94, 139, 128, 0.38)',
      },
    },
  },
  plugins: [],
};
