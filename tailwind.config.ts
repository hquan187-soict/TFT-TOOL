import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/lib/**/*.{js,ts,jsx,tsx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        page: 'var(--bg-page)',
        canvas: 'var(--bg-canvas)',
        surface: 'var(--bg-surface)',
        elevated: 'var(--bg-elevated)',
        slot: 'var(--bg-slot)',
        'surface-hover': 'var(--bg-hover)',
        'text-primary': 'var(--text-primary)',
        'text-secondary': 'var(--text-secondary)',
        'text-muted': 'var(--text-muted)',
        'border-subtle': 'var(--border-subtle)',
        'border-strong': 'var(--border-strong)',
        'border-default': 'var(--border-default)',
        'border-interactive': 'var(--border-interactive)',
        'accent-primary': 'var(--accent-primary)',
        'accent-subtle': 'var(--accent-subtle)',
        'tier-s': 'var(--tier-s)',
        'tier-a': 'var(--tier-a)',
        'tier-b': 'var(--tier-b)',
        'tier-c': 'var(--tier-c)',
        'tier-d': 'var(--tier-d)',
        tft: {
          bg: '#131519',
          surface: '#1B1E24',
          elevated: '#23272F',
          border: 'rgba(255, 255, 255, 0.07)',
          hover: '#23272F',
          accent: '#2DD4BF',
          spicy: '#4FA886',
          gold: '#C9AC47',
          cost: {
            1: '#64748b',
            2: '#22c55e',
            3: '#3b82f6',
            4: '#a855f7',
            5: '#eab308',
            6: '#f97316',
            7: '#ef4444',
          },
        },
      },
      fontFamily: {
        sans: [
          'var(--font-be-vietnam-pro)',
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          'var(--font-jetbrains-mono)',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
    },
  },
  plugins: [],
};

export default config;
