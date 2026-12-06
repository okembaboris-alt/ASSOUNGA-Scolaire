/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#EFF4FB', 100: '#DCE8F7', 200: '#B9CDEB', 300: '#8FAED7',
          400: '#5E82B8', 500: '#2E5793', 600: '#123D78', 700: '#0D3264',
          800: '#092950', 900: '#061F3F', 950: '#04152C',
        },
        accent: {
          50: '#FFF1F1', 100: '#FFE0E0', 200: '#FFC1C1', 300: '#FF8F8F',
          400: '#F94B4B', 500: '#E21B1B', 600: '#C90F0F', 700: '#A80B0B',
          800: '#860909', 900: '#650606',
        },
        gold: {
          50: '#FBF6EC', 100: '#F5EACD', 200: '#EBD49B', 300: '#E0BD69',
          400: '#D4A843', 500: '#B88A2E', 600: '#947024', 700: '#70561B',
          800: '#523E16', 900: '#382A11',
        },
        danger: {
          50: '#FDF2F2', 100: '#FCE4E4', 200: '#FACACA', 300: '#F7A5A5',
          400: '#F17878', 500: '#E04E4E', 600: '#C53636', 700: '#9E2929',
          800: '#771E1E', 900: '#571515',
        },
        success: {
          50: '#EDF7F0', 100: '#D4EDDB', 200: '#AADCB7', 300: '#7FCB92',
          400: '#4FB06B', 500: '#2D9550', 600: '#1F7A3E', 700: '#185F30',
          800: '#134A26', 900: '#0E361C',
        },
        warning: {
          50: '#FEF7E6', 100: '#FDEDC4', 200: '#FBD989', 300: '#F9C44E',
          400: '#F0AC2E', 500: '#D9901E', 600: '#B57316', 700: '#8E5911',
          800: '#6C4410', 900: '#4D320E',
        },
        info: {
          50: '#EEF4FA', 100: '#D7E5F3', 200: '#B0CCE8', 300: '#88B3DD',
          400: '#5E97C9', 500: '#3F7BAF', 600: '#2C6391', 700: '#214E74',
          800: '#1A3D5C', 900: '#142D45',
        },
      },
      boxShadow: {
        soft: '0 1px 3px -1px rgba(10, 34, 62, 0.06), 0 1px 2px -1px rgba(10, 34, 62, 0.04)',
        card: '0 4px 20px -6px rgba(10, 34, 62, 0.08), 0 2px 8px -4px rgba(10, 34, 62, 0.06)',
        glow: '0 0 0 3px rgba(52, 94, 139, 0.10)',
        elevated: '0 8px 32px -8px rgba(10, 34, 62, 0.12), 0 4px 12px -6px rgba(10, 34, 62, 0.08)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in': {
          '0%': { opacity: '0', transform: 'translateX(-12px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'count-up': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.3s ease-out',
        'slide-in': 'slide-in 0.25s ease-out',
        'scale-in': 'scale-in 0.2s ease-out',
        'count-up': 'count-up 0.4s ease-out',
      },
    },
  },
  plugins: [],
}
