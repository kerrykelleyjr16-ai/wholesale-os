import type { Config } from 'tailwindcss'
const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        bg: { DEFAULT: '#0a0a0a', card: '#0f0f0f', elevated: '#111111' },
        border: { DEFAULT: '#333333', accent: '#444444' },
        text: { primary: '#e5e5e5', secondary: '#aaaaaa', muted: '#666666' },
        blue: { accent: '#7b9fff', dim: '#1a1a2e' },
        green: { accent: '#7fff7b', dim: '#1a2e1a' },
        red: { accent: '#ff7b7b', dim: '#2e1a1a' },
        yellow: { accent: '#ffff7b', dim: '#2e2e1a' },
        cyan: { accent: '#7bffff', dim: '#1a2e2e' },
        purple: { accent: '#ff7bff', dim: '#2e1a2e' },
      },
      fontFamily: {
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
}
export default config
