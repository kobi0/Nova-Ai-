/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./index.tsx",
    "./App.tsx",
    "./firebaseConfig.ts",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./hooks/**/*.{js,ts,jsx,tsx}",
    "./services/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      animation: {
        'slow-spin': 'spin 10s linear infinite',
        'star-glow': 'star-glow 2s ease-in-out infinite',
        'popup-enter': 'popup-enter 0.3s ease-out forwards',
        'periodic-shine': 'periodic-shine 2s linear infinite',
        'fade-in': 'fade-in 0.5s ease-out forwards',
        'pop-in': 'pop-in 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards',
        'side-to-side': 'side-to-side 3s ease-in-out infinite',
        'title-glow': 'title-glow 3s ease-in-out infinite',
      },
      keyframes: {
        'star-glow': {
          '0%, 100%': { transform: 'scale(1)', filter: 'drop-shadow(0 0 5px rgba(255, 255, 255, 0.5))' },
          '50%': { transform: 'scale(1.2)', filter: 'drop-shadow(0 0 15px rgba(255, 255, 255, 0.8))' },
        },
        'popup-enter': {
          '0%': { opacity: '0', transform: 'translate(-50%, 10px) scale(0.9)' },
          '100%': { opacity: '1', transform: 'translate(-50%, 0) scale(1)' },
        },
        'periodic-shine': {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'pop-in': {
          '0%': { opacity: '0', transform: 'scale(0.8)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'side-to-side': {
          '0%, 100%': { transform: 'translateX(-5px)' },
          '50%': { transform: 'translateX(5px)' },
        },
        'title-glow': {
          '0%, 100%': { textShadow: '0 0 10px rgba(59, 130, 246, 0.5)' },
          '50%': { textShadow: '0 0 25px rgba(59, 130, 246, 0.8)' },
        },
      },
    },
  },
  plugins: [],
}
