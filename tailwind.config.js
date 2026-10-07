/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        chalk: {
          white: '#F5F0E8',
          cream: '#EDE8DC',
          warm: '#D9D0BE',
          dim: '#B8B0A0',
        },
        board: {
          black: '#0A0B0D',
          deep: '#0D0F12',
          dark: '#111418',
          surface: '#161A20',
          raised: '#1C2128',
          border: '#242A33',
        },
        pulse: {
          red: '#E84040',
          orange: '#F07030',
          amber: '#E8A820',
          green: '#40C880',
          cyan: '#30C8C8',
          blue: '#4090F0',
        },
        accent: {
          primary: '#58D8A0',
          secondary: '#F07030',
          glow: '#40C880',
        }
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'Impact', 'sans-serif'],
        heading: ['"DM Serif Display"', 'Georgia', 'serif'],
        body: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
        sketch: ['"Caveat"', 'cursive'],
      },
      backgroundImage: {
        'chalk-noise': "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.04'/%3E%3C/svg%3E\")",
      },
      animation: {
        'heartbeat': 'heartbeat 1.2s ease-in-out infinite',
        'pulse-line': 'pulseLine 2s ease-in-out infinite',
        'float': 'float 6s ease-in-out infinite',
        'float-delay': 'float 6s ease-in-out 3s infinite',
        'chalk-in': 'chalkIn 0.8s ease-out forwards',
        'draw-line': 'drawLine 1.5s ease-out forwards',
        'blink': 'blink 1s step-end infinite',
        'spin-slow': 'spin 12s linear infinite',
        'wiggle': 'wiggle 0.5s ease-in-out',
      },
      keyframes: {
        heartbeat: {
          '0%, 100%': { transform: 'scale(1)' },
          '14%': { transform: 'scale(1.15)' },
          '28%': { transform: 'scale(1)' },
          '42%': { transform: 'scale(1.1)' },
          '56%': { transform: 'scale(1)' },
        },
        pulseLine: {
          '0%': { strokeDashoffset: '1000' },
          '100%': { strokeDashoffset: '0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px) rotate(-1deg)' },
          '50%': { transform: 'translateY(-16px) rotate(1deg)' },
        },
        chalkIn: {
          '0%': { opacity: '0', filter: 'blur(8px)', letterSpacing: '0.5em' },
          '100%': { opacity: '1', filter: 'blur(0)', letterSpacing: 'normal' },
        },
        drawLine: {
          '0%': { strokeDashoffset: '2000', opacity: '0' },
          '10%': { opacity: '1' },
          '100%': { strokeDashoffset: '0', opacity: '1' },
        },
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(-2deg)' },
          '50%': { transform: 'rotate(2deg)' },
        },
      },
      boxShadow: {
        'chalk': '0 0 0 1px rgba(245,240,232,0.08)',
        'chalk-md': '0 4px 24px rgba(0,0,0,0.4), 0 0 0 1px rgba(245,240,232,0.06)',
        'glow-green': '0 0 30px rgba(64,200,128,0.3), 0 0 60px rgba(64,200,128,0.1)',
        'glow-red': '0 0 30px rgba(232,64,64,0.3)',
        'glow-amber': '0 0 20px rgba(232,168,32,0.25)',
        'inner-chalk': 'inset 0 1px 0 rgba(245,240,232,0.08)',
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}