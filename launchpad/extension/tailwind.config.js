/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{ts,tsx,html}'],
  theme: {
    extend: {
      colors: {
        primary: '#01696F',
        'primary-dark': '#015055',
        'primary-light': '#E6F4F4',
        background: '#F7F6F2',
        surface: '#FFFFFF',
        text: '#28251D',
        muted: '#7A7974',
        border: '#D4D1CA',
        error: '#A12C7B',
        success: '#437A22',
        warning: '#964219',
      },
      borderRadius: {
        card: '8px',
        input: '6px',
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
