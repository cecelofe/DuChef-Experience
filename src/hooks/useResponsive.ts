import { useWindowDimensions } from 'react-native';
import { Breakpoints, Layout } from '@/src/theme/tokens';

export type ResponsiveTier = 'phone' | 'tablet' | 'desktop' | 'wide';

export interface ResponsiveInfo {
  width: number;
  height: number;
  tier: ResponsiveTier;
  isPhone: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isWide: boolean;
  isLandscape: boolean;
  /** Maximum content width for the current viewport. */
  contentMaxWidth: number;
  /** Horizontal page gutter for the current tier. */
  gutter: number;
  /** Sensible number of grid columns for cards/professionals. */
  gridColumns: number;
  /** Number of columns for compact category tiles. */
  categoryColumns: number;
  /** Number of columns for dashboards/stat tiles. */
  statColumns: number;
}

/**
 * Central responsive contract used by every screen. Breakpoints mirror
 * `src/theme/tokens.ts` so phone, tablet and desktop layouts never drift apart.
 */
export function useResponsive(): ResponsiveInfo {
  const { width, height } = useWindowDimensions();
  const tier: ResponsiveTier =
    width >= Breakpoints.xl
      ? 'wide'
      : width >= Breakpoints.lg
        ? 'desktop'
        : width >= Breakpoints.md
          ? 'tablet'
          : 'phone';

  const isPhone = tier === 'phone';
  const isTablet = tier === 'tablet';
  const isDesktop = tier === 'desktop' || tier === 'wide';
  const isWide = tier === 'wide';

  const gutter = isDesktop
    ? Layout.gutterDesktop
    : isTablet
      ? Layout.gutterTablet
      : Layout.gutterPhone;

  const gridColumns = isWide ? 4 : isDesktop ? 3 : isTablet ? 2 : 1;
  const categoryColumns = isWide ? 8 : isDesktop ? 6 : isTablet ? 4 : 3;
  const statColumns = isWide ? 4 : isDesktop ? 4 : isTablet ? 2 : 2;

  return {
    width,
    height,
    tier,
    isPhone,
    isTablet,
    isDesktop,
    isWide,
    isLandscape: width > height,
    contentMaxWidth: isDesktop ? Layout.maxContent : isTablet ? 980 : width,
    gutter,
    gridColumns,
    categoryColumns,
    statColumns,
  };
}
