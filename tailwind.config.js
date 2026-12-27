/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
    extend: {
      borderRadius: {},
      fontFamily: {
        sans: ["Barlow", "system-ui", "sans-serif"],
        title: ["Limelight", "Georgia", "serif"],
        number: ["Bebas Neue", "Number Fallback", "sans-serif"],
      },
      colors: Object.fromEntries(
        [
          "page",
          "panel",
          "cell",
          "board",
          "ink",
          "title",
          "accent",
          "accent-ink",
          "letter",
          "letter-ink",
        ].map((name) => [name, `rgb(var(--${name}) / <alpha-value>)`]),
      ),
    },
  },
  plugins: [require("tailwindcss-animate")],
};
