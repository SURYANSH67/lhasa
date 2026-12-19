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
        'warm-ivory': '#F8F4F2',
        'coffee-brown': '#471447',
        'dark-walnut': '#2D1733',
        'natural-wood': '#C7A47A',
        'sand-beige': '#EDE5EF',
        'soft-cream': '#FFFCFA',
        'muted-olive': '#716579',
        // Semantic & backwards-compatible aliases mapped strictly to the Lhasa palette
        'deep-espresso': '#2D1733',
        'muted-bronze': '#C7A47A',
        sand: '#EDE5EF',
        lhasa: {
          ivory: '#F8F4F2',
          cream: '#FFFCFA',
          coffee: '#471447',
          walnut: '#2D1733',
          wood: '#C7A47A',
          sand: '#EDE5EF',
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
