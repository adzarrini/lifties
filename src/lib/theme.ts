import { useColorScheme } from 'react-native';

// Colours from the logo: red-orange #C94125, red #9E2117, maroon #5B0809, brown-black #2D0204.
const light = {
  bg: '#F7F0EA',
  card: '#FFFFFF',
  text: '#2A0E0B',
  muted: '#86675F',
  line: '#EADBD2',
  accent: '#B8361F', // the logo's red-orange, a touch darker so white text on it stays readable
  accentSoft: '#F7E1D9',
};

const dark: typeof light = {
  bg: '#140807',
  card: '#22110E',
  text: '#F7ECE7',
  muted: '#B39890',
  line: '#3B221C',
  accent: '#E0583A',
  accentSoft: '#3A1A13',
};

export type Theme = typeof light;
export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);

/** One colour per program day (cards, badges, the workout header): red-orange, red, amber, brown. */
export const DAY_COLORS = ['#C94125', '#8E1B14', '#B5641C', '#6E4433'];

/** A logged set. */
export const DONE = '#2E9E5B';
