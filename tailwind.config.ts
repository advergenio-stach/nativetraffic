import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#08090c",
        panel: "#0d0e13",
        panel2: "#15161e",
        line: "#1e2029",
        muted: "#a2a4bd",
        faint: "#7d7f98",
        /** Interface: selection, focus, links. */
        brand: "#a99cff",
        /** State only: good, attention, bad. Never decoration. */
        accent: "#4ade80",
        warn: "#f5b544",
        bad: "#f87171",
        info: "#7ea6ff",
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: { pop: "0 24px 60px -12px rgb(0 0 0 / 0.8)" },
    },
  },
  plugins: [],
} satisfies Config;
