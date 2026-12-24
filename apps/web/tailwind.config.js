/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace']
      },
      colors: {
        paper: '#F6F4EF',
        surface: '#FFFFFF',
        ink: '#17211C',
        line: '#D8D3C8',
        'line-strong': '#BDB6A7',
        muted: '#5C665F',
        apotek: {
          DEFAULT: '#14533C',
          hover: '#0F412F',
          soft: '#E6F0EC'
        },
        transfer: {
          DEFAULT: '#1D4E89',
          soft: '#E8EFF7'
        },
        racik: {
          DEFAULT: '#4A3F6B',
          soft: '#EFEBF6'
        },
        warn: {
          DEFAULT: '#9A5B13',
          soft: '#FBF3E4'
        },
        danger: {
          DEFAULT: '#9E2A2B',
          soft: '#FBECEC'
        }
      }
    }
  },
  plugins: []
}
