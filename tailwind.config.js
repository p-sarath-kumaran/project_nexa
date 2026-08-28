/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'nexa-bg': '#05070d',
        'nexa-panel': '#0a0e18',
        'nexa-border': '#1a2030',
        'nexa-accent': '#00d4ff',
        'nexa-glow': '#0099ff',
      },
      animation: {
        'orb-idle': 'orb-idle 4s ease-in-out infinite',
        'orb-listening': 'orb-listening 1.5s ease-in-out infinite',
        'orb-processing': 'orb-processing 0.8s ease-in-out infinite',
        'orb-speaking': 'orb-speaking 1s ease-in-out infinite',
        'orb-pulse': 'orb-pulse 3s ease-in-out infinite',
        'spin-slow': 'spin 3s linear infinite',
        'spin-very-slow': 'spin 8s linear infinite',
        'spin-reverse-slow': 'spin-reverse 6s linear infinite',
        'fade-in': 'fade-in 0.4s ease-out',
        'slide-up': 'slide-up 0.3s ease-out',
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
      },
      keyframes: {
        'orb-idle': {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.9', boxShadow: '0 0 60px 20px rgba(0, 153, 255, 0.15)' },
          '50%': { transform: 'scale(1.03)', opacity: '1', boxShadow: '0 0 80px 30px rgba(0, 153, 255, 0.25)' },
        },
        'orb-listening': {
          '0%, 100%': { transform: 'scale(1)', boxShadow: '0 0 60px 20px rgba(0, 212, 255, 0.3)' },
          '50%': { transform: 'scale(1.08)', boxShadow: '0 0 100px 40px rgba(0, 212, 255, 0.5)' },
        },
        'orb-processing': {
          '0%, 100%': { transform: 'scale(0.95) rotate(0deg)', boxShadow: '0 0 50px 15px rgba(0, 153, 255, 0.2)' },
          '50%': { transform: 'scale(1.05) rotate(180deg)', boxShadow: '0 0 70px 25px rgba(0, 153, 255, 0.4)' },
        },
        'orb-speaking': {
          '0%, 100%': { transform: 'scale(1)', boxShadow: '0 0 60px 20px rgba(0, 212, 255, 0.25)' },
          '25%': { transform: 'scale(1.06)', boxShadow: '0 0 90px 35px rgba(0, 212, 255, 0.4)' },
          '75%': { transform: 'scale(0.98)', boxShadow: '0 0 70px 25px rgba(0, 212, 255, 0.3)' },
        },
        'orb-pulse': {
          '0%, 100%': { opacity: '0.6', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.05)' },
        },
        'spin-reverse': {
          '0%': { transform: 'rotate(360deg)' },
          '100%': { transform: 'rotate(0deg)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 20px 5px rgba(0, 212, 255, 0.2)' },
          '50%': { boxShadow: '0 0 40px 15px rgba(0, 212, 255, 0.4)' },
        },
      },
    },
  },
  plugins: [],
};
