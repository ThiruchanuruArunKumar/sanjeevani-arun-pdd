/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          light: '#f0fdfa', // teal-50
          teal: '#0ea5e9',  // teal/blue
          dark: '#0d9488',  // dark teal
          navy: '#0f172a',  // deep navy
          gray: '#64748b',  // slate-500
          cyan: '#06b6d4'   // bright cyan
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
