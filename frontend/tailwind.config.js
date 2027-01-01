import animate from 'tailwindcss-animate';

const token = (name) => `rgb(var(--ui-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./hooks/**/*.{js,ts,jsx,tsx}",
    "./services/**/*.{js,ts,jsx,tsx}",
    "./utils/**/*.{js,ts,jsx,tsx}",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Outfit', 'Lexend', 'system-ui', 'sans-serif'],
        headline: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        background: "var(--background)",
        surface: "var(--surface)",
        "surface-container-low": "var(--surface-container-low)",
        "surface-container-high": "var(--surface-container-high)",
        "surface-container-highest": "var(--surface-container-highest)",
        "surface-high": "var(--surface-high)",
        "surface-low": "var(--surface-low)",
        "presently-black": "#231F0F",
        "sungold": "#F9C406",
  
        text: "var(--on-surface)",
        textMuted: "var(--on-surface-variant)",
  
        primary: {
          DEFAULT: token("primary"),
          foreground: token("primary-foreground"),
        },
        foreground: token("foreground"),
        card: { DEFAULT: token("card"), foreground: token("foreground") },
        popover: { DEFAULT: token("popover"), foreground: token("foreground") },
        secondary: { DEFAULT: token("secondary"), foreground: token("foreground") },
        muted: { DEFAULT: token("muted"), foreground: token("muted-foreground") },
        accent: { DEFAULT: token("accent"), foreground: token("foreground") },
        destructive: { DEFAULT: token("destructive"), foreground: token("destructive-foreground") },
        border: token("border"),
        input: token("border"),
        ring: token("ring"),
        sidebar: {
          DEFAULT: token("card"),
          foreground: token("foreground"),
          primary: token("primary"),
          "primary-foreground": token("primary-foreground"),
          accent: token("accent"),
          "accent-foreground": token("foreground"),
          border: token("border"),
          ring: token("ring"),
        },
        "chart-1": "rgb(var(--chart-1) / <alpha-value>)",
        "chart-2": "rgb(var(--chart-2) / <alpha-value>)",
        "primary-container": "var(--primary-container)",
        "on-primary-fixed": "var(--on-primary-fixed)",
  
        outline: "var(--outline)",
        success: "var(--success)",
        error: "var(--error)",
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': { opacity: '0.4', transform: 'scale(1)' },
          '50%': { opacity: '0.6', transform: 'scale(1.1)' },
        },
        'auth-photo': {
          from: { transform: 'scale(1.06)' },
          to: { transform: 'scale(1)' },
        },
      },
      animation: {
        'pulse-glow': 'pulse-glow 8s ease-in-out infinite',
        'auth-photo': 'auth-photo 1.6s cubic-bezier(0.16, 1, 0.3, 1)',
      }
    },
  },
  plugins: [animate],
}
