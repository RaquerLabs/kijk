import { defineConfig } from '@pandacss/dev';

export default defineConfig({
  // Whether to use css reset
  preflight: true,

  // Where to look for your css declarations
  include: ['./src/**/*.{js,ts,svelte}'],

  // Files to exclude
  exclude: [],

  // No jsxFramework: Panda only emits the styled `styled-system/jsx` components for
  // react | preact | solid | vue | qwik. Svelte uses `css()` + `styled-system/patterns`.

  // Useful for theme customization
  theme: {
    extend: {
      tokens: {
        colors: {
          paper: { value: '#F3EEE4' },
          'paper-deep': { value: '#EAE3D5' },
          card: { value: '#FFFCF6' },
          white: { value: '#FFFFFF' },
          ink: { value: '#20242B' },
          'ink-2': { value: '#4D4B45' },
          muted: { value: '#837C6F' },
          placeholder: { value: '#9A9385' },
          line: { value: '#E3DACB' },
          'line-2': { value: '#EFE8DC' },
          accent: { value: '#E4572E' },
          'accent-deep': { value: '#C94721' },
          'accent-soft': { value: '#FBE9DF' },
          'accent-wash': { value: 'rgba(228, 87, 46, 0.10)' },
          teal: { value: '#2E6B66' },
          'teal-soft': { value: 'rgba(46, 107, 102, 0.10)' },
          'youtube-red': { value: '#E23A2E' }
        },
        fonts: {
          sans: {
            value:
              '-apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, Helvetica, Arial, sans-serif'
          },
          serif: {
            value:
              '"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif'
          },
          mono: {
            value: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
          }
        },
        shadows: {
          lg: {
            value: '0 24px 70px rgba(48, 37, 20, 0.14), 0 2px 8px rgba(48, 37, 20, 0.05)'
          },
          focus: {
            value: '0 24px 70px rgba(48, 37, 20, 0.16), 0 0 0 4px rgba(228, 87, 46, 0.12)'
          },
          accent: { value: '0 8px 20px rgba(228, 87, 46, 0.26)' },
          'accent-hover': { value: '0 10px 24px rgba(228, 87, 46, 0.32)' },
          mark: { value: '0 5px 14px rgba(228, 87, 46, 0.28)' }
        }
      },
      keyframes: {
        screenIn: {
          from: { opacity: '0', transform: 'translateY(5px)' },
          to: { opacity: '1', transform: 'none' }
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '25%': { transform: 'translateX(-5px)' },
          '50%': { transform: 'translateX(5px)' },
          '75%': { transform: 'translateX(-3px)' }
        }
      }
    }
  },

  conditions: {
    extend: {
      short: '@media (max-height: 640px) and (min-width: 721px)',
      mobile: '@media (max-width: 720px)',
      narrow: '@media (max-width: 420px)'
    }
  },

  globalCss: {
    'html, body': {
      margin: '0',
      minHeight: '100%'
    },
    body: {
      fontFamily: 'sans',
      color: 'ink',
      bg: 'paper',
      WebkitFontSmoothing: 'antialiased',
      overflowX: 'hidden',
      _before: {
        content: '""',
        position: 'fixed',
        inset: '0',
        pointerEvents: 'none',
        zIndex: '0',
        background:
          'radial-gradient(900px 480px at 88% -10%, token(colors.accent-wash), transparent 65%), radial-gradient(820px 480px at -8% 108%, token(colors.teal-soft), transparent 65%)'
      }
    },
    'button, input': {
      fontFamily: 'inherit'
    },
    'button:focus-visible, a:focus-visible': {
      outline: '2px solid',
      outlineColor: 'accent',
      outlineOffset: '2px'
    }
  },

  // The output directory for your css system
  outdir: 'styled-system'
});
