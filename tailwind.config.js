import tokens from './src/theme/tokens.js';

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: tokens.colors,
      fontFamily: {
        display: [tokens.fonts.display],
        body: [tokens.fonts.body],
        mono: [tokens.fonts.mono],
      },
      spacing: tokens.spacing,
      borderRadius: tokens.radii,
      backgroundImage: {
        blueprint: `linear-gradient(to right, ${tokens.colors.bg.grid} 1px, transparent 1px), linear-gradient(to bottom, ${tokens.colors.bg.grid} 1px, transparent 1px)`,
      },
      backgroundSize: {
        blueprint: '24px 24px',
      },
      transitionDuration: {
        fast: `${tokens.motion.fast * 1000}ms`,
        normal: `${tokens.motion.normal * 1000}ms`,
      },
    },
  },
  plugins: [],
};
