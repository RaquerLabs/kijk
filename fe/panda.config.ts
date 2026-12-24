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
          'card-lift': { value: '#FFFEFB' },
          white: { value: '#FFFFFF' },
          ink: { value: '#20242B' },
          'ink-2': { value: '#4D4B45' },
          muted: { value: '#837C6F' },
          placeholder: { value: '#9A9385' },
          line: { value: '#E3DACB' },
          'line-2': { value: '#EFE8DC' },
          scrollbar: { value: '#D8CFBF' },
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
          mark: { value: '0 5px 14px rgba(228, 87, 46, 0.28)' },
          panel: { value: '0 12px 30px rgba(48, 37, 20, 0.07)' },
          player: { value: '0 20px 50px rgba(25, 25, 35, 0.2)' },
          float: {
            value: '0 16px 40px rgba(10, 10, 20, 0.36), 0 0 0 7px rgba(255, 255, 255, 0.14)'
          },
          card: { value: '0 28px 80px rgba(30, 25, 15, 0.24), 0 3px 12px rgba(30, 25, 15, 0.08)' },
          jump: { value: '0 8px 24px rgba(20, 20, 30, 0.25)' },
          toast: { value: '0 10px 30px rgba(0, 0, 0, 0.22)' }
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
        },
        spin: {
          to: { transform: 'rotate(360deg)' }
        },
        stopPop: {
          '0%': { transform: 'scale(0.9)', opacity: '0.4' },
          '100%': { transform: 'scale(1)', opacity: '1' }
        },
        cardIn: {
          from: { opacity: '0', transform: 'translateY(6px) scale(0.985)' },
          to: { opacity: '1', transform: 'none' }
        },
        sheetIn: {
          from: { transform: 'translateY(28px)', opacity: '0' },
          to: { transform: 'none', opacity: '1' }
        },
        toastIn: {
          from: { opacity: '0', transform: 'translate(-50%, 8px)' },
          to: { opacity: '1', transform: 'translate(-50%, 0)' }
        }
      }
    }
  },

  conditions: {
    extend: {
      short: '@media (max-height: 640px) and (min-width: 721px)',
      compact: '@media (max-width: 800px)',
      mobile: '@media (max-width: 720px)',
      phone: '@media (max-width: 540px)',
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
