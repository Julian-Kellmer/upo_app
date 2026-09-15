import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#EEF0EA',
        surface: '#FFFFFF',
        ink: '#1B231F',
        inksoft: '#5B655D',
        line: '#DBDED3',
        necesidad: '#4A6B57',
        necesidadbg: '#E4EBE3',
        deseo: '#B9791E',
        deseobg: '#F3E7D2',
        ahorro: '#3E6B8A',
        ahorrobg: '#DEE7ED',
        anio: '#7A4B6B',
        aniobg: '#EFE1EA',
        ingreso: '#3F6B48',
        gasto: '#A6432F',
        accent: '#B9791E',
      },
      fontFamily: {
        serif: ['Newsreader', 'serif'],
        sans: ['Work Sans', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '14px',
      },
    },
  },
  plugins: [],
};
export default config;
