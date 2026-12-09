import React, { ReactNode } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';

export function PremiumGlass({
  children,
  style,
  interactive: _interactive,
  tint: _tint,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  interactive?: boolean;
  tint?: string;
}) {
  return <View style={style}>{children}</View>;
}

export function PremiumGlassGroup({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={style}>{children}</View>;
}
