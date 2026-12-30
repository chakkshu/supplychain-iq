// Single source of truth for colors, typography, spacing, and motion.
// All hex values live here; components and Tailwind reference these tokens.

export const colors = {
  bg: {
    base: '#0F1216',
    surface: '#1A1F26',
    elevated: '#242B34',
    grid: '#283139',
    edge: '#394450',
  },
  text: {
    primary: '#EDF2F7',
    secondary: '#B4C2D0',
    muted: '#8FA1B3',
    inverse: '#0F1216',
  },
  accent: {
    DEFAULT: '#FF6B1A',
    soft: '#FF8C4A',
    wash: '#3A2418',
  },
  status: {
    ok: '#2ECC71',
    warning: '#FFB020',
    critical: '#E74C3C',
    okText: '#5CE69A',
    warningText: '#FFC65C',
    criticalText: '#FF8A7A',
    okWash: '#163626',
    warningWash: '#3B2D14',
    criticalWash: '#3D1E1C',
  },
  chart: {
    demand: '#FF6B1A',
    forecast: '#FFB020',
    band: '#394450',
    stock: '#4DA6FF',
    reorder: '#E74C3C',
  },
};

export const fonts = {
  display: '"Barlow Condensed", "Arial Narrow", sans-serif',
  body: '"Inter", system-ui, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, monospace',
};

export const spacing = {
  1: '0.25rem',
  2: '0.5rem',
  3: '0.75rem',
  4: '1rem',
  5: '1.25rem',
  6: '1.5rem',
  8: '2rem',
  10: '2.5rem',
  12: '3rem',
};

export const radii = {
  panel: '2px',
  control: '2px',
};

export const motion = {
  fast: 0.15,
  normal: 0.25,
};

export default { colors, fonts, spacing, radii, motion };
