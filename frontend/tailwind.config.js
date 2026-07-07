/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // SnapClass brand palette (preserved from Streamlit prototype)
        primary: {
          DEFAULT: "#5865F2",
          50:  "#eef0fd",
          100: "#d5d9fb",
          200: "#aab3f7",
          300: "#808cf3",
          400: "#6b78f2",
          500: "#5865F2",
          600: "#3a47e4",
          700: "#2c39c8",
          800: "#222da0",
          900: "#192280",
        },
        secondary: {
          DEFAULT: "#EB459E",
          50:  "#fde8f3",
          100: "#f9c4e1",
          200: "#f589c6",
          300: "#f054af",
          400: "#eb459e",
          500: "#d6308a",
          600: "#b82474",
          700: "#9a1a5f",
          800: "#7c1249",
          900: "#5e0c36",
        },
        surface: {
          DEFAULT: "#0F0F1A",
          card:    "#1A1A2E",
          border:  "#2A2A3E",
          hover:   "#1E1E30",
          muted:   "#3A3A52",
        },
        text: {
          primary:   "#F0F0FF",
          secondary: "#A0A0C0",
          muted:     "#606080",
        },
      },
      fontFamily: {
        display: ['"Climate Crisis"', "sans-serif"],
        body:    ["Outfit", "sans-serif"],
        sans:    ["Outfit", "sans-serif"],
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
        "4xl": "2rem",
      },
      backgroundImage: {
        "gradient-primary": "linear-gradient(135deg, #5865F2 0%, #EB459E 100%)",
        "gradient-surface": "linear-gradient(180deg, #0F0F1A 0%, #1A1A2E 100%)",
        "gradient-card":    "linear-gradient(135deg, rgba(88,101,242,0.1) 0%, rgba(235,69,158,0.05) 100%)",
      },
      boxShadow: {
        "glow-primary":   "0 0 30px rgba(88,101,242,0.3)",
        "glow-secondary": "0 0 30px rgba(235,69,158,0.3)",
        "card":           "0 4px 24px rgba(0,0,0,0.4)",
        "card-hover":     "0 8px 40px rgba(88,101,242,0.2)",
      },
      animation: {
        "fade-in":     "fadeIn 0.4s ease-out",
        "slide-up":    "slideUp 0.4s ease-out",
        "slide-down":  "slideDown 0.3s ease-out",
        "pulse-slow":  "pulse 3s cubic-bezier(0.4,0,0.6,1) infinite",
        "float":       "float 3s ease-in-out infinite",
        "glow":        "glow 2s ease-in-out infinite alternate",
      },
      keyframes: {
        fadeIn:    { from: { opacity: "0" }, to: { opacity: "1" } },
        slideUp:   { from: { opacity: "0", transform: "translateY(16px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        slideDown: { from: { opacity: "0", transform: "translateY(-16px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        float: {
          "0%,100%": { transform: "translateY(0px)" },
          "50%":     { transform: "translateY(-8px)" },
        },
        glow: {
          from: { boxShadow: "0 0 20px rgba(88,101,242,0.3)" },
          to:   { boxShadow: "0 0 40px rgba(88,101,242,0.6)" },
        },
      },
    },
  },
  plugins: [],
};
