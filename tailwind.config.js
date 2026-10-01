/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: '#edf5ee',
          card: '#ffffff',
          soft: '#e2efe4',
          elevated: '#d6e8d9',
        },
        border: {
          DEFAULT: '#c9ddce',
        },
        ink: {
          DEFAULT: '#193629',
          muted: '#5d7466',
        },
        brand: {
          50: '#eff8f1',
          100: '#dceee1',
          200: '#b9ddc4',
          300: '#8cc6a0',
          400: '#4b9c69',
          500: '#28824c',
          600: '#1d6d3f',
          700: '#195835',
          800: '#16462d',
        },
        muted: '#5d7466',
      },
      boxShadow: {
        soft: '0 12px 30px rgba(24, 62, 40, 0.07)',
        glow: '0 0 0 1px rgba(40, 130, 76, 0.12), 0 12px 30px rgba(40, 130, 76, 0.12)',
      },
      borderRadius: {
        xl: '1rem',
        '2xl': '1.35rem',
        '3xl': '1.75rem',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
