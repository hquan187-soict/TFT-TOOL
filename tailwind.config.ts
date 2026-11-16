import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        tft: {
          bg: '#0B0F19',
          surface: '#131B2E',
          elevated: '#1B253D',
          border: '#1E293B',
          hover: '#334155',
          accent: '#38BDF8',
          spicy: '#10B981',
          gold: '#F59E0B',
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
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};

export default config;
