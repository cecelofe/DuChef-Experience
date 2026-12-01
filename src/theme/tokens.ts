export type ThemeMode = 'light' | 'dark';

export interface ThemePalette {
  mode: ThemeMode;
  // Core brand colors
  forest: string;
  forestDeep: string;
  forestLight: string;
  champagne: string;
  champagneLight: string;
  champagneDark: string;
  ivory: string;
  obsidian: string;

  // Surfaces
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  card: string;
  border: string;
  borderStrong: string;
  overlay: string;

  // Text
  text: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  textOnForest: string;
  textOnGold: string;

  // Semantics
  primary: string;
  accent: string;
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
  forest: '#0F2E24',
  forestDeep: '#091E17',
  forestLight: '#1A4738',
  champagne: '#C9A66B',
  champagneLight: '#EFE3CC',
  champagneDark: '#9A7840',
  ivory: '#FAF8F4',
  obsidian: '#0E1110',

  background: '#FAF8F4',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#F2EFE8',
  card: '#FFFFFF',
  border: '#E6E0D4',
  borderStrong: '#D3C9B8',
  overlay: 'rgba(9, 30, 23, 0.55)',

  text: '#121715',
  textSecondary: '#47524D',
  textMuted: '#7A8580',
  textInverse: '#FAF8F4',
  textOnForest: '#FAF8F4',
  textOnGold: '#0F2E24',

  primary: '#0F2E24',
  accent: '#C9A66B',
  success: '#1D6F4E',
  successSoft: '#E4F3EC',
  warning: '#B57B24',
  warningSoft: '#FBF1DF',
  danger: '#B83A3A',
  dangerSoft: '#FCEAEA',
  info: '#255B7A',
  infoSoft: '#E6F1F7',
};

export const darkPalette: ThemePalette = {
  mode: 'dark',
  forest: '#163D30',
  forestDeep: '#0B1D17',
  forestLight: '#215846',
  champagne: '#D4B47C',
  champagneLight: '#31291C',
  champagneDark: '#B89254',
  ivory: '#FAF8F4',
  obsidian: '#0E1110',

  background: '#0D1210',
  surface: '#141B18',
  surfaceElevated: '#1A2420',
  surfaceMuted: '#1E2824',
  card: '#141B18',
  border: '#24312C',
  borderStrong: '#33453E',
  overlay: 'rgba(0, 0, 0, 0.7)',

  text: '#F5F2EB',
  textSecondary: '#BCC6C1',
  textMuted: '#84938C',
  textInverse: '#0E1110',
  textOnForest: '#FAF8F4',
  textOnGold: '#0D1210',

  primary: '#D4B47C',
  accent: '#D4B47C',
  success: '#3EB481',
  successSoft: '#162F24',
  warning: '#E0A64A',
  warningSoft: '#2E2414',
  danger: '#E06464',
  dangerSoft: '#311919',
  info: '#5AA4D4',
  infoSoft: '#152734',
};

export const Fonts = {
  display: 'PlayfairDisplay_600SemiBold',
  displayBold: 'PlayfairDisplay_700Bold',
  displayRegular: 'PlayfairDisplay_400Regular',
  sans: 'PlusJakartaSans_400Regular',
  sansMedium: 'PlusJakartaSans_500Medium',
  sansSemiBold: 'PlusJakartaSans_600SemiBold',
  sansBold: 'PlusJakartaSans_700Bold',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 40,
};

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
};

export const Shadows = {
  card: {
    shadowColor: '#091E17',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  elevated: {
    shadowColor: '#091E17',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 6,
  },
};

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

export function formatDateBR(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
