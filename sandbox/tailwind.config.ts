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
        // ── Hackathon Palette ──────────────────────────────────────────────
        'black-beauty':  '#020201',
        'surface':       '#0A0B0E',
        'border-subtle': '#1C1F26',
        'dazzling-blue': '#1338C5',
        'tangerine':     '#F45802',
        // Shades
        'blue-dim':      '#0D2A9E',
        'blue-glow':     '#1338C580',
        'orange-dim':    '#C44001',
        'orange-glow':   '#F4580230',
      },
      fontFamily: {
        sans:  ['Space Grotesk', 'system-ui', 'sans-serif'],
        mono:  ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      backgroundImage: {
        'glow-blue':   'radial-gradient(ellipse at top left, rgba(19,56,197,0.22) 0%, transparent 60%)',
        'glow-orange': 'radial-gradient(ellipse at bottom right, rgba(244,88,2,0.06) 0%, transparent 60%)',
      },
      animation: {
        'pulse-slow':  'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'blink':       'blink 1.2s step-end infinite',
        'slide-in':    'slideIn 0.4s ease-out',
        'shake':       'shake 0.5s ease-in-out',
      },
      keyframes: {
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0' },
        },
        slideIn: {
          from: { opacity: '0', transform: 'translateY(-8px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%':      { transform: 'translateX(-6px)' },
          '40%':      { transform: 'translateX(6px)' },
          '60%':      { transform: 'translateX(-4px)' },
          '80%':      { transform: 'translateX(4px)' },
        },
      },
      boxShadow: {
        'glow-blue':   '0 0 30px rgba(19,56,197,0.35), 0 0 60px rgba(19,56,197,0.15)',
        'glow-orange': '0 0 30px rgba(244,88,2,0.45), 0 0 60px rgba(244,88,2,0.20)',
        'card':        '0 1px 3px rgba(0,0,0,0.5), 0 4px 16px rgba(0,0,0,0.3)',
      },
    },
  },
  plugins: [],
}

export default config
