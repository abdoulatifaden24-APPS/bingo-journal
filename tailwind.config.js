/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.tsx", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        dauber: {
          pink: "#FF2E93",
          cyan: "#00E5FF",
          gold: "#FFC94A",
          purple: "#8B5CF6"
        },
        ink: {
          950: "#0F0A18",
          900: "#1A1025",
          800: "#241634",
          700: "#332047",
          600: "#4A2E63"
        },
        paper: {
          50: "#FBF8FF",
          100: "#F1EAFA"
        }
      },
      fontFamily: {
        display: ["Baloo2_700Bold"],
        body: ["Inter_400Regular"],
        "body-semibold": ["Inter_600SemiBold"],
        "body-bold": ["Inter_700Bold"]
      }
    }
  },
  plugins: []
};
