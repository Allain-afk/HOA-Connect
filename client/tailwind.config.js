/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        border:     "hsl(var(--border))",
        input:      "hsl(var(--input))",
        ring:       "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT:    "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          50:  "#eff6ff",
          100: "#dbeafe",
          200: "#bfdbfe",
          300: "#93c5fd",
          400: "#60a5fa",
          500: "#3b82f6",
          600: "#2563eb",
          700: "#1d4ed8",
          800: "#1e40af",
          900: "#1e3a8a",
        },
        secondary: {
          DEFAULT:    "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT:    "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT:    "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT:    "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        card: {
          DEFAULT:    "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT:    "hsl(221 83% 15%)",
          foreground: "hsl(214 32% 65%)",
          active:     "hsl(217 91% 60%)",
          hover:      "hsl(221 83% 21%)",
          border:     "hsl(221 83% 20%)",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        xl: "calc(var(--radius) + 4px)",
        "2xl": "calc(var(--radius) + 8px)",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ['"Plus Jakarta Sans"', "Inter", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        "gradient-blue":      "linear-gradient(135deg, #2563eb 0%, #3b82f6 50%, #60a5fa 100%)",
        "gradient-blue-soft": "linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)",
        "gradient-card":      "linear-gradient(145deg, #ffffff 0%, #f0f7ff 100%)",
        "gradient-hero":      "linear-gradient(160deg, #1e3a8a 0%, #1d4ed8 40%, #3b82f6 100%)",
      },
      boxShadow: {
        "blue-sm":  "0 1px 3px 0 rgb(37 99 235 / 0.12), 0 1px 2px -1px rgb(37 99 235 / 0.12)",
        "blue-md":  "0 4px 16px -2px rgb(37 99 235 / 0.18), 0 2px 8px -2px rgb(37 99 235 / 0.10)",
        "blue-lg":  "0 10px 40px -4px rgb(37 99 235 / 0.22), 0 4px 16px -4px rgb(37 99 235 / 0.14)",
        "card":     "0 1px 3px 0 rgb(0 0 0 / 0.06), 0 1px 2px -1px rgb(0 0 0 / 0.06)",
        "elevated": "0 24px 48px -24px rgb(15 23 42 / 0.22), 0 2px 6px -2px rgb(15 23 42 / 0.08)",
        "card-hover": "0 8px 24px -4px rgb(37 99 235 / 0.14), 0 2px 8px -2px rgb(0 0 0 / 0.06)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to:   { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in": {
          from: { opacity: "0", transform: "translateX(-12px)" },
          to:   { opacity: "1", transform: "translateX(0)" },
        },
        shimmer: {
          "0%":   { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px) rotate(0deg)" },
          "33%":      { transform: "translateY(-18px) rotate(3deg)" },
          "66%":      { transform: "translateY(-8px) rotate(-2deg)" },
        },
        "float-slow": {
          "0%, 100%": { transform: "translateY(0px) scale(1)" },
          "50%":      { transform: "translateY(-24px) scale(1.04)" },
        },
        "float-reverse": {
          "0%, 100%": { transform: "translateY(0px) rotate(0deg)" },
          "40%":      { transform: "translateY(14px) rotate(-3deg)" },
          "80%":      { transform: "translateY(6px) rotate(1deg)" },
        },
        pulse: {
          "0%, 100%": { opacity: "0.5" },
          "50%":      { opacity: "0.9" },
        },
      },
      animation: {
        "fade-in":       "fade-in 0.35s ease-out",
        "slide-in":      "slide-in 0.25s ease-out",
        shimmer:         "shimmer 1.6s infinite linear",
        float:           "float 7s ease-in-out infinite",
        "float-slow":    "float-slow 9s ease-in-out infinite",
        "float-reverse": "float-reverse 8s ease-in-out infinite",
        pulse:           "pulse 4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
