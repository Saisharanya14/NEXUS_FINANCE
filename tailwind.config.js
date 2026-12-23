/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        navy: {
          950: '#070B18',
          900: '#0B1120',
          850: '#0D1426',
          800: '#111A30',
          750: '#162039',
          700: '#1E2A47',
        },
        accent: {
          cyan: '#00D4FF',
          blue: '#4263EB',
          violet: '#9B5CFF',
          emerald: '#20D6A2',
          amber: '#FFB84D',
          crimson: '#F05252',
        },
      },
      boxShadow: {
        panel: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 12px 32px -12px rgba(0,0,0,0.55)',
        'panel-light': '0 1px 3px rgba(15,23,42,0.06), 0 8px 24px -12px rgba(15,23,42,0.08)',
        'cyan-hairline': '0 0 0 1px rgba(0,212,255,0.22), 0 12px 32px -16px rgba(0,212,255,0.18)',
      },
    },
  },
  plugins: [],
};
