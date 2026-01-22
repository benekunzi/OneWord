import { Platform } from 'react-native';

export const colors = {
  background: '#F8F3ED',
  surface: '#FCF7F1',
  surfaceAlt: '#F2E7D8',
  ink: '#1B1A17',
  mutedInk: '#5A5148',
  accent: '#E14B2F',
  accentSoft: '#F3B89A',
  stroke: '#E6D7C6',
  guide: '#EAD3C1',
};

export const fonts = {
  display: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    default: 'serif',
  }),
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'monospace',
  }),
};

export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
};

export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
};

export const typography = {
  h1: {
    fontFamily: fonts.display,
    fontSize: 32,
    lineHeight: 40,
  },
  h2: {
    fontFamily: fonts.display,
    fontSize: 24,
    lineHeight: 32,
  },
  h3: {
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 28,
  },
  body: {
    fontFamily: fonts.mono,
    fontSize: 16,
    lineHeight: 24,
  },
  caption: {
    fontFamily: fonts.mono,
    fontSize: 14,
    lineHeight: 20,
  },
};
