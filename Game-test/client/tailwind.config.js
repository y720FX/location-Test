/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        felt: {
          DEFAULT: '#1a5c2a',
          dark: '#0f3d1c',
          light: '#2d7a3a',
        },
        gold: {
          DEFAULT: '#d4af37',
          light: '#f0d060',
          dark: '#a88a20',
        },
        card: {
          bg: '#fef9f0',
          border: '#c8b89a',
        },
      },
      fontFamily: {
        game: ['"Noto Serif SC"', 'serif'],
      },
      boxShadow: {
        card: '0 2px 8px rgba(0,0,0,0.4)',
        table: 'inset 0 0 60px rgba(0,0,0,0.3)',
        gold: '0 0 12px rgba(212,175,55,0.6)',
      },
    },
  },
  plugins: [],
}
