import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        saffron: {
          DEFAULT: "#F97316",
          hover: "#EA580C",
          tint: "#FFF7ED",
          line: "#FFEDD5",
        },
        ink: {
          DEFAULT: "#0F172A",
          card: "#1E293B",
        },
        canvas: "#FFFFFF",
        mist: "#F8FAFC",
        line: "#E2E8F0",
        mute: "#475569",
        whatsapp: {
          DEFAULT: "#16A34A",
          hover: "#15803D",
        },
        status: {
          preparing: "#F59E0B",
          delivery: "#2563EB",
          delivered: "#10B981",
        },
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "ui-sans-serif", "system-ui", "sans-serif"],
        arabic: ["var(--font-plex-arabic)", "var(--font-jakarta)", "sans-serif"],
      },
      boxShadow: {
        card: "0 24px 60px -36px rgba(15, 23, 42, 0.45)",
      },
    },
  },
};

export default config;
