import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#172033",
        brand: { 50: "#eff6ff", 600: "#2563eb", 700: "#1d4ed8" },
        cream: "#F7F4EF",
        coral: "#C84C37",
        teal: "#2F9E8F",
        amber: "#D98E04",
        rust: "#C2410C",
      },
    },
  },
  plugins: [],
};

export default config;
