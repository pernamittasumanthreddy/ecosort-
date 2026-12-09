/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: "#245B45",
        deep: "#163D30",
        cream: "#F7F6EF",
        sand: "#ECE9DC",
        borderwarm: "#E2DFD3",
        muted: "#777D77",
        accent: "#A7C957",
        ink: "#1E2521",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        display: ["Manrope", "Inter", "system-ui", "sans-serif"],
        accent: ["Poppins", "Inter", "sans-serif"],
      },
      boxShadow: {
        soft: "0 4px 20px -4px rgba(22, 61, 48, 0.08)",
        card: "0 1px 3px rgba(22, 61, 48, 0.05), 0 8px 24px -10px rgba(22, 61, 48, 0.08)",
      },
    },
  },
  plugins: [],
};
