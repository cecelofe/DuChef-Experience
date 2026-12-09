import { GlassContainer, GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import React, { ReactNode, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, StyleProp, View, ViewStyle } from 'react-native';
import { useDuChef } from '@/src/store/DuChefContext';
import { getPremiumTheme } from './tokens';

function useGlass() {
  const [reduceTransparency, setReduceTransparency] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceTransparencyEnabled?.()
      .then(setReduceTransparency)
      .catch(() => setReduceTransparency(false));
  }, []);
  return useMemo(() => {
    if (reduceTransparency) return false;
    try {
      return Boolean(isGlassEffectAPIAvailable() && isLiquidGlassAvailable());
    } catch {
      return false;
    }
  }, [reduceTransparency]);
}

export function PremiumGlass({
  children,
  style,
  interactive = false,
  tint,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  interactive?: boolean;
  tint?: string;
}) {
  const { palette } = useDuChef();
  const theme = getPremiumTheme(palette.mode);
  const available = useGlass();
  if (!available) {
    return (
      <View style={[{ backgroundColor: theme.surfaceElevated, shadowColor: theme.shadow }, style]}>
        {children}
      </View>
    );
  }
  return (
    <GlassView
      glassEffectStyle="regular"
      isInteractive={interactive}
      tintColor={tint ?? 'rgba(255,253,248,0.20)'}
      colorScheme={theme.mode}
      style={style}
    >
      {children}
    </GlassView>
  );
}

export function PremiumGlassGroup({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const available = useGlass();
  if (!available) {
    return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, style]}>{children}</View>;
  }
  return (
    <GlassContainer spacing={10} style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, style]}>
      {children}
    </GlassContainer>
  );
}
