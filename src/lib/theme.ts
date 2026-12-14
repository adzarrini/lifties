import { useColorScheme } from 'react-native';

// Neutral backgrounds; highlights in the logo's colours (red-orange #C94125, red #9E2117,
// maroon #5B0809).
const light = {
  bg: '#F2F4F7',
  card: '#FFFFFF',
  text: '#101828',
  muted: '#667085',
  line: '#E4E7EC',
  accent: '#B8361F', // the logo's red-orange, a touch darker so white text on it stays readable
  accentSoft: '#F7E1D9',
};

const dark: typeof light = {
  bg: '#0B0D12',
  card: '#171A21',
  text: '#F2F4F7',
  muted: '#98A2B3',
  line: '#2A2F3A',
  accent: '#E0583A',
  accentSoft: '#3A1A13',
};

export type Theme = typeof light;
export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);

/** One colour per program day (cards, badges, the workout header): red-orange, red, amber, brown. */
export const DAY_COLORS = ['#C94125', '#8E1B14', '#B5641C', '#6E4433'];

/** A logged set. */
export const DONE = '#2E9E5B';
