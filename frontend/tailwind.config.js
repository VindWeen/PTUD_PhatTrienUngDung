/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        soft: {
          bg: '#f4f7fb',
          card: '#ffffff',
          darkBg: '#0b1220',
          darkCard: '#111b2e',
          darkCardHover: '#17233b',
          darkBorder: '#24324d',
          sidebar: '#0f2347',
          sidebarDark: '#09152b',
          banner: '#154696',
          bannerDark: '#0f3573',
        },
        brand: {
          50: '#eaf1fb',
          100: '#d4e2f7',
          400: '#3b82f6',
          500: '#1d5bbf',
          600: '#154696',
          700: '#0f3573',
        },
        lhu: {
          blue: '#154696',
          gold: '#d99b00',
          red: '#c81e2b',
        },
      },
      boxShadow: {
        'soft-sm': '0 4px 14px rgba(0, 0, 0, 0.03), 0 0 1px rgba(0, 0, 0, 0.08)',
        'soft-md': '0 10px 30px rgba(0, 0, 0, 0.05), 0 2px 6px rgba(0, 0, 0, 0.02)',
        'soft-lg': '0 20px 40px rgba(0, 0, 0, 0.08)',
        'soft-dark': '0 10px 30px rgba(0, 0, 0, 0.35)',
      },
      borderRadius: {
        'soft-sm': '14px',
        'soft': '20px',
        'soft-lg': '28px',
        'soft-xl': '36px',
      },
    },
  },
  plugins: [],
};
