import { useColorScheme } from 'react-native';

const light = {
  bg: '#F2F4F7',
  card: '#FFFFFF',
  text: '#101828',
  muted: '#667085',
  line: '#E4E7EC',
  accent: '#E8590C',
  accentSoft: '#FFE8D9',
};

const dark: typeof light = {
  bg: '#0B0D12',
  card: '#171A21',
  text: '#F2F4F7',
  muted: '#98A2B3',
  line: '#2A2F3A',
  accent: '#FF7A33',
  accentSoft: '#3A2216',
};

export type Theme = typeof light;
export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);

/** One colour per program day, used on the calendar and day cards. */
export const DAY_COLORS = ['#E8590C', '#2F6FDE', '#7C3AED', '#12B76A'];
