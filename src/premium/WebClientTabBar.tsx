import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePremiumTheme } from './components';
import { PremiumRadius, PremiumType } from './tokens';

type TabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  descriptors: Record<string, { options: { title?: string; tabBarBadge?: unknown; tabBarIcon?: (props: { focused: boolean; color: string; size: number }) => React.ReactNode } }>;
  navigateToTab: (routeKey: string) => void;
};

export function WebClientTabBar({ state, descriptors, navigateToTab }: TabBarProps) {
  const theme = usePremiumTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const desktop = width >= 980;

  return (
    <View
      style={
        desktop
          ? [styles.sidebar, { backgroundColor: theme.surfaceElevated, borderRightColor: theme.border }]
          : [
              styles.bottomBar,
              {
                backgroundColor: theme.surfaceElevated,
                borderTopColor: theme.border,
                paddingBottom: Math.max(insets.bottom, 8),
              },
            ]
      }
    >
      {desktop ? (
        <View style={styles.brand}>
          <View style={[styles.brandMark, { backgroundColor: theme.primary }]}>
            <Ionicons name="restaurant" size={19} color={theme.primaryText} />
          </View>
          <View>
            <Text style={[styles.brandName, { color: theme.text }]}>DuChef</Text>
            <Text style={[styles.brandSub, { color: theme.textMuted }]}>MARKETPLACE</Text>
          </View>
        </View>
      ) : null}

      <View style={desktop ? styles.desktopItems : styles.mobileItems}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const options = descriptors[route.key].options;
          const label = String(options.title ?? route.name);
          const badge = typeof options.tabBarBadge === 'number' ? options.tabBarBadge : 0;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={() => navigateToTab(route.key)}
              style={({ pressed }) => [
                desktop ? styles.desktopItem : styles.mobileItem,
                desktop && focused ? { backgroundColor: theme.primarySoft } : null,
                pressed ? { opacity: 0.8 } : null,
              ]}
            >
              <View style={{ position: 'relative' }}>
                {options.tabBarIcon?.({
                  focused,
                  color: focused ? theme.primary : theme.textMuted,
                  size: 21,
                })}
                {badge > 0 ? (
                  <View style={[styles.badge, { backgroundColor: theme.primary }]}>
                    <Text style={[styles.badgeText, { color: theme.primaryText }]}>{badge > 9 ? '9+' : badge}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.label, { color: focused ? theme.primary : theme.textMuted }]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      {desktop ? (
        <Pressable
          onPress={() => {
            const profile = state.routes.find((route) => route.name === 'profile');
            if (profile) navigateToTab(profile.key);
          }}
          accessibilityLabel="Perfil DuChef"
          style={[styles.demoCard, { backgroundColor: theme.surfaceMuted }]}
        >
          <View style={[styles.demoAvatar, { backgroundColor: theme.primary }]}>
            <Text style={[styles.demoAvatarText, { color: theme.primaryText }]}>C</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.demoName, { color: theme.text }]}>Camila Duarte</Text>
            <Text style={[styles.demoSub, { color: theme.textMuted }]}>Cliente demo</Text>
          </View>
          <Ionicons name="chevron-forward" size={15} color={theme.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: { width: 224, borderRightWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, paddingTop: 26, paddingBottom: 18, justifyContent: 'flex-start', gap: 22 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8 },
  brandMark: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  brandName: { ...PremiumType.h3, fontSize: 18 },
  brandSub: { ...PremiumType.kicker, fontSize: 8, marginTop: 1 },
  desktopItems: { gap: 4 },
  desktopItem: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, borderRadius: PremiumRadius.md, paddingHorizontal: 12 },
  mobileItems: { flexDirection: 'row', width: '100%', justifyContent: 'space-around', alignItems: 'center', paddingTop: 7 },
  mobileItem: { alignItems: 'center', gap: 3, minWidth: 60, paddingVertical: 3 },
  label: { ...PremiumType.caption, fontSize: 11.5, fontWeight: '600' },
  badge: { position: 'absolute', top: -4, right: -8, minWidth: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  badgeText: { ...PremiumType.caption, fontSize: 9, fontWeight: '700', lineHeight: 11 },
  bottomBar: { borderTopWidth: StyleSheet.hairlineWidth },
  demoCard: { marginTop: 'auto', flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: PremiumRadius.md, padding: 9 },
  demoAvatar: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  demoAvatarText: { ...PremiumType.caption, fontWeight: '700' },
  demoName: { ...PremiumType.caption, fontWeight: '700', fontSize: 11 },
  demoSub: { ...PremiumType.caption, fontSize: 9.5 },
});
