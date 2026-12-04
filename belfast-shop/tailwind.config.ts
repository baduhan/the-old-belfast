import type { Config } from "tailwindcss";

export default {
  // hover efektleri yalnızca fareli cihazlarda — dokunmatikte "takılı kalan" parlamayı önler
  future: { hoverOnlyWhenSupported: true },
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0a0705",
        oak: "#1a110b",
        brass: { DEFAULT: "#c9a25a", light: "#ecd29a", dark: "#8a6a32" },
        cream: "#f2e8d5",
        moss: "#5f8a3a",
        neon: "#8dffb0",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 24px 4px rgba(236,210,154,.45)",
      },
    },
  },
  plugins: [],
} satisfies Config;
