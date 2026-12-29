/** @type {import('tailwindcss').Config} */
// Design tokens live in src/styles/tokens.css. Tailwind maps them here so
// components can use utilities (bg-surface-raised, text-ink-muted, ...) while
// the actual values stay auditable in one CSS file.
const token = (name) => `var(--${name})`;

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          canvas: token('surface-canvas'),
          raised: token('surface-raised'),
          raisedT: token('surface-raised-translucent'),
          sunken: token('surface-sunken'),
          board: token('surface-board'),
        },
        ink: {
          strong: token('ink-strong'),
          strongT: token('ink-strong-translucent'),
          strongSoft: token('ink-strong-soft'),
          DEFAULT: token('ink'),
          muted: token('ink-muted'),
          faint: token('ink-faint'),
          inverse: token('ink-inverse'),
        },
        accent: {
          DEFAULT: token('accent'),
          strong: token('accent-strong'),
          soft: token('accent-soft'),
          ink: token('accent-ink'),
        },
        success: {
          DEFAULT: token('success'),
          soft: token('success-soft'),
          ink: token('success-ink'),
        },
        danger: {
          DEFAULT: token('danger'),
          soft: token('danger-soft'),
          ink: token('danger-ink'),
        },
        warning: {
          DEFAULT: token('warning'),
          strong: token('warning-strong'),
          soft: token('warning-soft'),
          ink: token('warning-ink'),
        },
        info: {
          DEFAULT: token('info'),
          soft: token('info-soft'),
        },
        line: {
          subtle: token('border-subtle'),
          subtleSoft: token('border-subtle-soft'),
          control: token('border-control'),
          strong: token('border-strong'),
        },
      },
      borderRadius: {
        xs: token('radius-xs'),
        sm: token('radius-sm'),
        md: token('radius-md'),
        lg: token('radius-lg'),
        xl: token('radius-xl'),
        '2xl': token('radius-2xl'),
      },
      boxShadow: {
        xs: token('shadow-xs'),
        sm: token('shadow-sm'),
        md: token('shadow-md'),
        lg: token('shadow-lg'),
        xl: token('shadow-xl'),
      },
      fontSize: {
        '2xs': ['var(--text-2xs)', { lineHeight: 'var(--leading-normal)' }],
        xs: ['var(--text-xs)', { lineHeight: 'var(--leading-normal)' }],
        sm: ['var(--text-sm)', { lineHeight: 'var(--leading-normal)' }],
        base: ['var(--text-base)', { lineHeight: 'var(--leading-normal)' }],
        md: ['var(--text-md)', { lineHeight: 'var(--leading-normal)' }],
        lg: ['var(--text-lg)', { lineHeight: 'var(--leading-snug)' }],
        xl: ['var(--text-xl)', { lineHeight: 'var(--leading-snug)' }],
        '2xl': ['var(--text-2xl)', { lineHeight: 'var(--leading-tight)' }],
        '3xl': ['var(--text-3xl)', { lineHeight: 'var(--leading-tight)' }],
      },
      letterSpacing: {
        tight: 'var(--tracking-tight)',
        normal: 'var(--tracking-normal)',
        wide: 'var(--tracking-wide)',
        wider: 'var(--tracking-wider)',
      },
      fontFamily: {
        ui: ['var(--font-ui)'],
        display: ['var(--font-display)'],
      },
      spacing: {
        1: 'var(--space-1)',
        2: 'var(--space-2)',
        3: 'var(--space-3)',
        4: 'var(--space-4)',
        5: 'var(--space-5)',
        6: 'var(--space-6)',
        8: 'var(--space-8)',
        10: 'var(--space-10)',
      },
      transitionDuration: {
        instant: 'var(--dur-instant)',
        fast: 'var(--dur-fast)',
        base: 'var(--dur-base)',
        slow: 'var(--dur-slow)',
        slower: 'var(--dur-slower)',
      },
      transitionTimingFunction: {
        standard: 'var(--ease-standard)',
        out: 'var(--ease-out)',
        spring: 'var(--ease-spring)',
      },
      zIndex: {
        raised: '10',
        sticky: '20',
        overlay: '40',
        modal: '50',
        toast: '60',
        confetti: '70',
      },
    },
  },
  plugins: [],
};
