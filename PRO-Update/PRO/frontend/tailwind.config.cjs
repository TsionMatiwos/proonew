/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        primary: {
          100: "#E0E7FF",
          300: "#818CF8",
          400: "#6366F1",
          500: "#4F46E5",
          600: "#4338CA",
          700: "#312E81",
        },
        accent: "#22C55E",
      },
      boxShadow: {
        glass: "0 8px 32px 0 rgba(15,23,42,0.37)",
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
};

