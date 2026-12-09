import { Platform } from 'react-native';
import { Fonts, ThemeMode } from '@/src/theme/tokens';

export interface PremiumTheme {
  mode: ThemeMode;
  background: string;
  backgroundAlt: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primaryStrong: string;
  primarySoft: string;
  primaryText: string;
  gold: string;
  goldSoft: string;
  border: string;
  danger: string;
  success: string;
  overlay: string;
  shadow: string;
}

const LIGHT: PremiumTheme = {
  mode: 'light',
  background: '#F7F4EE',
  backgroundAlt: '#F1EDE4',
  surface: '#FFFDF8',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#EDE8DE',
  text: '#111713',
  textSecondary: '#5D6961',
  textMuted: '#89938C',
  primary: '#1E4D3A',
  primaryStrong: '#153B2C',
  primarySoft: '#E5EEE5',
  primaryText: '#FFFDF8',
  gold: '#B5814C',
  goldSoft: '#F1E4D2',
  border: 'rgba(17,23,19,0.09)',
  danger: '#B42318',
  success: '#2F6B4B',
  overlay: 'rgba(8,15,11,0.46)',
  shadow: '#24352B',
};

const DARK: PremiumTheme = {
  mode: 'dark',
  background: '#0B100D',
  backgroundAlt: '#0F1511',
  surface: '#141B16',
  surfaceElevated: '#1A231C',
  surfaceMuted: '#222D25',
  text: '#F7F4EC',
  textSecondary: '#B8C3BA',
  textMuted: '#8C998F',
  primary: '#8BD6AE',
  primaryStrong: '#A5E4C1',
  primarySoft: '#172A1E',
  primaryText: '#0B100D',
  gold: '#D6A56D',
  goldSoft: '#2A2118',
  border: 'rgba(255,255,255,0.10)',
  danger: '#FF8A80',
  success: '#8BD6AE',
  overlay: 'rgba(0,0,0,0.56)',
  shadow: '#000000',
};

export function getPremiumTheme(mode: ThemeMode): PremiumTheme {
  return mode === 'dark' ? DARK : LIGHT;
}

function font(weight: 'regular' | 'medium' | 'semiBold' | 'bold') {
  if (Platform.OS === 'ios') return undefined;
  if (Platform.OS === 'android') {
    return weight === 'bold' || weight === 'semiBold' ? 'sans-serif-medium' : 'sans-serif';
  }
  return Fonts[weight];
}

export const PremiumType = {
  display: {
    fontFamily: font('bold'),
    fontSize: 34,
    lineHeight: 39,
    fontWeight: '700' as const,
    letterSpacing: -1.1,
  },
  h1: {
    fontFamily: font('bold'),
    fontSize: 28,
    lineHeight: 33,
    fontWeight: '700' as const,
    letterSpacing: -0.7,
  },
  h2: {
    fontFamily: font('bold'),
    fontSize: 22,
    lineHeight: 27,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
  },
  h3: {
    fontFamily: font('semiBold'),
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600' as const,
    letterSpacing: -0.2,
  },
  body: {
    fontFamily: font('regular'),
    fontSize: 15.5,
    lineHeight: 22,
    fontWeight: '400' as const,
  },
  bodyStrong: {
    fontFamily: font('semiBold'),
    fontSize: 15.5,
    lineHeight: 22,
    fontWeight: '600' as const,
  },
  subhead: {
    fontFamily: font('medium'),
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '500' as const,
  },
  caption: {
    fontFamily: font('medium'),
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500' as const,
  },
  kicker: {
    fontFamily: font('bold'),
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700' as const,
    letterSpacing: 1.1,
  },
};

export const PremiumRadius = {
  sm: 12,
  md: 16,
  lg: 22,
  xl: 28,
  hero: 32,
  pill: 999,
} as const;

export const PremiumSpacing = {
  screen: 20,
  tablet: 32,
  desktop: 48,
  section: 28,
  cardGap: 14,
} as const;

export const PremiumShadow = {
  card: {
    shadowColor: '#1A2A20',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 4,
  },
  floating: {
    shadowColor: '#1A2A20',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 30,
    elevation: 8,
  },
} as const;

export const premiumFonts = { font };
