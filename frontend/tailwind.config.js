/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Core Lhasa Redesign Palette
        'warm-ivory': '#F1E8F3',
        'coffee-brown': '#54145F',
        'dark-walnut': '#2D1733',
        'natural-wood': '#A98552',
        'sand-beige': '#E2D4E5',
        'soft-cream': '#FBF8FC',
        'muted-olive': '#716579',
        // Semantic & backwards-compatible aliases mapped strictly to the Lhasa palette
        'deep-espresso': '#2D1733',
        'muted-bronze': '#A98552',
        sand: '#E2D4E5',
        lhasa: {
          ivory: '#F1E8F3',
          cream: '#FBF8FC',
          coffee: '#54145F',
          walnut: '#2D1733',
          wood: '#A98552',
          sand: '#E2D4E5',
          olive: '#716579',
          white: '#FFFFFF',
        },
      },
      fontFamily: {
        serif: [
          'var(--font-serif)',
          'Manrope',
          'sans-serif',
        ],
        sans: [
          'var(--font-sans)',
          'Manrope',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        display: [
          'var(--font-serif)',
          'Manrope',
          'sans-serif',
        ],
      },
      borderRadius: {
        xs: '2px',
        sm: '6px',
        md: '10px',
        lg: '14px',
        xl: '18px',
        '2xl': '24px',
        '3xl': '32px',
      },
    },
  },
  plugins: [],
};
