/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        base: {
          DEFAULT: '#0A0D16',
          elevated: '#12172A',
          card: '#161C33',
        },
        line: 'rgba(255,255,255,0.08)',
        ink: {
          DEFAULT: '#F3F5F9',
          muted: '#9AA3B8',
          faint: '#5D6480',
        },
        coral: {
          DEFAULT: '#FF5C72',
          soft: '#FF8199',
        },
        violet: {
          DEFAULT: '#7C5CFF',
          soft: '#A48BFF',
        },
        mint: {
          DEFAULT: '#2FDDA6',
          soft: '#6FE9C3',
        },
        amber: {
          DEFAULT: '#FFB648',
          soft: '#FFCB7D',
        },
      },
      fontFamily: {
        display: ['"Sora"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      borderRadius: {
        xl: '1rem',
        '2xl': '1.375rem',
        '3xl': '1.75rem',
      },
      boxShadow: {
        glass: '0 8px 32px rgba(0,0,0,0.35)',
        glow: '0 0 0 1px rgba(255,255,255,0.06), 0 8px 40px rgba(124,92,255,0.18)',
      },
      backgroundImage: {
        'mesh-1': 'radial-gradient(circle at 15% 20%, rgba(255,92,114,0.20), transparent 40%), radial-gradient(circle at 85% 15%, rgba(124,92,255,0.22), transparent 45%), radial-gradient(circle at 50% 90%, rgba(47,221,166,0.12), transparent 40%)',
        'accent-gradient': 'linear-gradient(135deg, #FF5C72 0%, #7C5CFF 100%)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: 0, transform: 'translateY(8px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.5s ease-out both',
        shimmer: 'shimmer 2.5s linear infinite',
      },
    },
  },
  plugins: [],
};
