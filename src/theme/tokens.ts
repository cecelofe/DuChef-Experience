export type ThemeMode = 'light' | 'dark';

export interface ThemePalette {
  mode: ThemeMode;
  background: string;
  surface: string;
  surfaceSecondary: string;
  border: string;
  borderStrong: string;
  overlay: string;

  text: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;

  primary: string;
  primaryHover: string;
  primarySoft: string;
  primaryText: string;

  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
}

export const lightPalette: ThemePalette = {
  mode: 'light',
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceSecondary: '#F6F7F8',
  border: '#E7E9EC',
  borderStrong: '#CFD5DC',
  overlay: 'rgba(17, 24, 22, 0.45)',

  text: '#111816',
  textSecondary: '#44504B',
  textMuted: '#56615C',
  textInverse: '#FFFFFF',

  primary: '#166534',
  primaryHover: '#14532D',
  primarySoft: '#ECFDF3',
  primaryText: '#FFFFFF',

  success: '#15803D',
  successSoft: '#ECFDF3',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  info: '#1D4ED8',
  infoSoft: '#DBEAFE',
};

export const darkPalette: ThemePalette = {
  mode: 'dark',
  background: '#0F1211',
  surface: '#171C1A',
  surfaceSecondary: '#1E2522',
  border: '#2A332F',
  borderStrong: '#3B4742',
  overlay: 'rgba(0, 0, 0, 0.65)',

  text: '#F8FAF9',
  textSecondary: '#C2CCC7',
  textMuted: '#9AA7A1',
  textInverse: '#0F1211',

  primary: '#22C55E',
  primaryHover: '#16A34A',
  primarySoft: '#14291E',
  primaryText: '#071A0E',

  success: '#22C55E',
  successSoft: '#14291E',
  warning: '#F59E0B',
  warningSoft: '#2E2311',
  danger: '#EF4444',
  dangerSoft: '#311515',
  info: '#60A5FA',
  infoSoft: '#162436',
};

export const Fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
};

/** Single source of truth for adaptive layout across phone, tablet and desktop. */
export const Breakpoints = {
  xs: 0,
  sm: 480,
  md: 768,
  lg: 1024,
  xl: 1280,
  xxl: 1536,
} as const;

export const Layout = {
  maxContent: 1240,
  maxNarrow: 760,
  maxWide: 1440,
  gutterPhone: 16,
  gutterTablet: 24,
  gutterDesktop: 32,
  sidebarWidth: 224,
  topBarHeight: 64,
  minTouchTarget: 44,
} as const;

export const Typography = {
  display: { fontSize: 34, lineHeight: 40, letterSpacing: -0.8 },
  h1: { fontSize: 27, lineHeight: 33, letterSpacing: -0.5 },
  h2: { fontSize: 21, lineHeight: 27, letterSpacing: -0.3 },
  h3: { fontSize: 17, lineHeight: 23, letterSpacing: -0.2 },
  body: { fontSize: 15, lineHeight: 22 },
  bodySmall: { fontSize: 13.5, lineHeight: 19 },
  caption: { fontSize: 12.5, lineHeight: 17 },
  overline: { fontSize: 11.5, lineHeight: 15, letterSpacing: 0.9 },
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 26,
  pill: 999,
};

export const Shadows = {
  subtle: {
    shadowColor: '#111816',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  elevated: {
    shadowColor: '#111816',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 5,
  },
};

export function formatBRL(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const cents = Math.round(safe * 100);
  const hasCents = Math.abs(cents % 100) !== 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(cents / 100);
}

export function formatCentsBRL(cents: number): string {
  const safeCents = Number.isFinite(cents) ? Math.round(cents) : 0;
  return formatBRL(safeCents / 100);
}

export function formatDateBR(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
