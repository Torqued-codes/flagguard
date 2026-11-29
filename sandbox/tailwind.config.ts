import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'black-beauty': '#020201',
        'panel':        '#06070B',
        'dazzling-blue':'#1338C5',
        'tangerine':    '#F45802',
      },
      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        sans:    ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono:    ['var(--font-mono)', 'monospace'],
      },
      boxShadow: {
        'panel-blue':   '0 0 40px -10px rgba(19, 56, 197, 0.45)',
        'panel-orange': '0 0 40px -10px rgba(244, 88, 2, 0.40)',
      },
    },
  },
  plugins: [],
}

export default config
