import typography from "@tailwindcss/typography";

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{astro,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        // Early-web defaults: Times for everything, Courier for code.
        sans: ['"Times New Roman"', "Times", "serif"],
        serif: ['"Times New Roman"', "Times", "serif"],
        mono: ['"Courier New"', "Courier", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [typography],
};
