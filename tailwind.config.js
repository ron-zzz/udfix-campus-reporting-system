/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: '#0a140f',
          card: '#0f1f17',
          soft: '#132a1f',
        },
        border: {
          DEFAULT: '#1e3a2a',
        },
        brand: {
          50: '#e9fbe9',
          200: '#a9f0a9',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
        },
        muted: '#8fb3a0',
      },
      borderRadius: {
        xl: '0.9rem',
        '2xl': '1.25rem',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
