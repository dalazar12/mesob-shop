import type { Config } from "tailwindcss";
export default {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: { colors: { brand: { DEFAULT: "#0F5132", dark: "#0A3622", gold: "#E9A826" } } } },
  plugins: [],
} satisfies Config;
