/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        desk: token('desk'),
        paper: token('paper'),
        ink: token('ink'),
        'ink-2': token('ink-2'),
        line: token('line'),
        rule: token('rule'),
        mark: token('mark'),
        'mint-ink': token('mint-ink'),
        margin: token('margin'),
      },
      fontFamily: {
        display: ['"Bricolage Grotesque Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"Atkinson Hyperlegible Next"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        caption: ['0.8125rem', { lineHeight: '1.35rem' }],
        small: ['0.9375rem', { lineHeight: '1.45rem' }],
        body: ['1.0625rem', { lineHeight: '1.7rem' }],
        lead: ['1.25rem', { lineHeight: '1.95rem' }],
        h3: ['1.25rem', { lineHeight: '1.6rem', letterSpacing: '-0.01em' }],
        h2: ['1.625rem', { lineHeight: '2rem', letterSpacing: '-0.02em' }],
        h1: ['2.25rem', { lineHeight: '2.5rem', letterSpacing: '-0.025em' }],
        display: ['clamp(2.6rem, 6vw, 4.5rem)', { lineHeight: '0.98', letterSpacing: '-0.035em' }],
      },
      borderRadius: {
        card: '6px',
        control: '10px',
        panel: '18px',
      },
      boxShadow: {
        card: '0 1px 0 rgb(var(--line)), 0 10px 24px -14px rgb(var(--shadow) / 0.35)',
        lift: '0 2px 0 rgb(var(--line)), 0 22px 40px -22px rgb(var(--shadow) / 0.5)',
      },
      maxWidth: {
        read: '42rem',
        page: '68rem',
      },
    },
  },
  plugins: [],
};
