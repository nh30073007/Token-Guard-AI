import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
      },
      backgroundColor: {
        "glass": "rgba(15, 20, 35, 0.6)",
      },
      backdropBlur: {
        "glass": "16px",
      },
      boxShadow: {
        "glass": "0 8px 32px 0 rgba(0, 0, 0, 0.3)",
      },
      borderColor: {
        "glass": "rgba(255, 255, 255, 0.08)",
      }
    },
  },
  plugins: [],
};
export default config;