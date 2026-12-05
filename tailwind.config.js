/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        alabaster: '#F6F4EE',
        stone: '#ECE8DD',
        parchment: '#E4DFD2',
        ink: '#181A17',
        forest: '#1F2A22',
        moss: '#3E5641',
        cane: '#A67C52',
        terracotta: '#B5533C',
        sage: '#7A8C78',
      },
      transitionTimingFunction: {
        architectural: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
