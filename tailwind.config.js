/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}", // <- важно, чтобы включались все файлы Vue
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
