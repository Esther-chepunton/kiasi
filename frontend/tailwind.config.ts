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
        background: '#BFCFBB',
        surface: '#F0F3EF',
        'surface-elevated': '#FAFBF9',
        'surface-dark': '#344C3D',
        'text-primary': '#344C3D',
        'text-secondary': '#455548',
        'text-muted': '#5A6F62',
        accent: '#73BA8E',
        'fill-primary': '#344C3D',
        'status-error': '#5C3828',
        'status-warning': '#6B4E32',
        // Brand anchors
        'sage-hint': '#BFCFBB',
        sage: '#8EA58C',
        moss: '#73BA8E',
        evergreen: '#344C3D',
      },
      fontFamily: {
        brand: "'IBM Plex Sans', system-ui, sans-serif",
        body: "'IBM Plex Sans', system-ui, sans-serif",
      },
      borderRadius: {
        sm: '8px',
        md: '12px',
        lg: '16px',
        xl: '24px',
        card: '16px',
        button: '12px',
        chip: '20px',
        input: '12px',
      },
      spacing: {
        xs: '8px',
        sm: '16px',
        md: '24px',
        lg: '32px',
        xl: '40px',
      },
      boxShadow: {
        card: '0 1px 3px rgba(52, 76, 61, 0.06)',
        elevated: '0 2px 8px rgba(52, 76, 61, 0.08)',
        modal: '0 -2px 16px rgba(52, 76, 61, 0.10)',
      },
    },
  },
  plugins: [],
};
