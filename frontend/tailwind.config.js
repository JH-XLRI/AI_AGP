/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          900: '#0B1E33',
          800: '#0F2A47',
          700: '#163A5F',
        },
        accent: {
          500: '#7C3AED',
        },
      },
    },
  },
  plugins: [],
};
