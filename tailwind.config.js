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
      boxShadow: {
        ...tokens.shadows,
        'glow-ok': tokens.glows.ok,
        'glow-warning': tokens.glows.warning,
        'glow-critical': tokens.glows.critical,
        'glow-offline': tokens.glows.offline,
        'glow-accent': tokens.glows.accent,
      },
      backgroundImage: {
        blueprint: `linear-gradient(to right, ${tokens.colors.bg.grid} 1px, transparent 1px), linear-gradient(to bottom, ${tokens.colors.bg.grid} 1px, transparent 1px)`,
        hazard: `repeating-linear-gradient(45deg, ${tokens.colors.status.warning} 0, ${tokens.colors.status.warning} 6px, ${tokens.colors.bg.base} 6px, ${tokens.colors.bg.base} 12px)`,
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
