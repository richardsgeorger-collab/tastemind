import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0f0f0f",
        surface: "#1a1a1a",
        surface2: "#202020",
        green: "#1db954",
        greenDim: "#179443",
        ink: "#ededed",
        sub: "#9a9a9a",
        faint: "#6a6a6a",
        line: "rgba(255,255,255,0.08)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      maxWidth: {
        shell: "1080px",
      },
    },
  },
  plugins: [],
};

export default config;
