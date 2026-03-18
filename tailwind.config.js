/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: {
          50: '#FBF8F3',
          100: '#F6F1E8',
          200: '#EFE6D6',
        },
        ink: {
          900: '#141414',
          700: '#2B2B2B',
          600: '#3A3A3A',
        },
        accent: {
          red: '#D14B3A',
          olive: '#3E5F3C',
          amber: '#F2B84B',
          cyan: '#4BC0D9',
        },
      },
      fontFamily: {
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'Liberation Mono', 'Courier New', 'monospace'],
        sans: ['system-ui', 'Segoe UI', 'Inter', 'Arial', 'sans-serif'],
      },
      borderRadius: {
        card: '6px',
      },
      boxShadow: {
        card: '0 1px 0 rgba(20,20,20,.25)',
      },
    },
  },
  plugins: [],
}

