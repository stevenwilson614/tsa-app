/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#E23B2E',
          'primary-dark': '#C12C20',
          'primary-tint': '#FDEAE7',
          accent: '#E8A317',
          'accent-tint': '#FDF2DC',
          ink: '#241B16',
          bg: '#FBF7EF',
          surface: '#FFFFFF',
          border: '#ECE3D6',
          muted: '#8A7B6D',
          success: '#3F9D5A',
          'success-tint': '#E7F3EC',
        },
        team: {
          merah: '#E23B2E',
          biru: '#2D6CDF',
          hijau: '#3F9D5A',
          kuning: '#E8A317',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(36,27,22,0.04), 0 4px 16px rgba(36,27,22,0.06)',
        nav: '0 -1px 12px rgba(36,27,22,0.08)',
      },
      borderRadius: {
        xl: '12px',
        '2xl': '16px',
      },
    },
  },
  plugins: [],
}
