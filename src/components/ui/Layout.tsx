import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import {
  Pressable,
  ScrollView,
  ScrollViewProps,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, Layout, Radii, Typography } from '@/src/theme/tokens';
import { SemanticIcon, GastronomyIconName } from '@/src/components/ui/GastronomyIcon';

/**
 * Responsive page container: phones scroll edge-to-edge, tablets and desktops
 * receive a centered content column with a stable max width.
 */
export function ScreenScroll({
  children,
  maxWidth = Layout.maxContent,
  contentContainerStyle,
  bottomPadding = 40,
  topInset = true,
  ...rest
}: ScrollViewProps & {
  children: React.ReactNode;
  maxWidth?: number;
  bottomPadding?: number;
  topInset?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { palette } = useDuChef();
  const { gutter } = useResponsive();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={[
        {
          paddingHorizontal: gutter,
          paddingTop: topInset ? Math.max(insets.top + 12, 20) : 12,
          paddingBottom: Math.max(insets.bottom + bottomPadding, bottomPadding),
          alignItems: 'center',
        },
        contentContainerStyle,
      ]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      {...rest}
    >
      <View style={{ width: '100%', maxWidth }}>{children}</View>
    </ScrollView>
  );
}

export function PageHeader({
  title,
  subtitle,
  kicker,
  onBack,
  right,
  icon,
  style,
}: {
  title: string;
  subtitle?: string;
  kicker?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  icon?: GastronomyIconName;
  style?: StyleProp<ViewStyle>;
}) {
  const { palette } = useDuChef();
  const router = useRouter();
  const { isPhone } = useResponsive();
  return (
    <View style={[styles.pageHeader, style]}>
      <View style={styles.pageHeaderMain}>
        {onBack ? (
          <Pressable
            onPress={onBack ?? (() => router.back())}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            hitSlop={8}
            style={({ pressed }) => [
              styles.backBtn,
              { backgroundColor: palette.surfaceSecondary, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Ionicons name="arrow-back" size={20} color={palette.text} />
          </Pressable>
        ) : null}
        {icon ? (
          <View style={[styles.headerIcon, { backgroundColor: palette.primarySoft }]}>
            <SemanticIcon name={icon} size={22} color={palette.primary} />
          </View>
        ) : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          {kicker ? (
            <Text
              style={[styles.kicker, { color: palette.primary }]}
              numberOfLines={isPhone ? 2 : 1}
            >
              {kicker}
            </Text>
          ) : null}
          <Text style={[styles.pageTitle, { color: palette.text }]} numberOfLines={2}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.pageSub, { color: palette.textSecondary }]}>{subtitle}</Text>
          ) : null}
        </View>
        {!isPhone && right ? <View style={styles.headerRight}>{right}</View> : null}
      </View>
      {isPhone && right ? (
        <View style={[styles.headerRight, styles.headerRightPhone]}>{right}</View>
      ) : null}
    </View>
  );
}

/**
 * Gap-safe responsive grid. Each cell receives a percentage width and inner
 * padding, so large desktop columns never produce horizontal overflow.
 */
export function ResponsiveGrid({
  columns,
  gap = 16,
  children,
  style,
}: {
  columns: number;
  gap?: number;
  children: React.ReactNode[];
  style?: StyleProp<ViewStyle>;
}) {
  const safeColumns = Math.max(1, Math.floor(columns));
  const cellWidth = 100 / safeColumns;
  // React.Children.toArray flattens nested arrays so callers can pass
  // `items.map(...)` directly without the whole list collapsing into one cell.
  const items = React.Children.toArray(children);
  return (
    <View style={[{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -gap / 2 }, style]}>
      {items.map((child, index) => (
        <View
          key={index}
          style={{
            width: `${cellWidth}%`,
            paddingHorizontal: gap / 2,
            marginBottom: gap,
          }}
        >
          {child}
        </View>
      ))}
    </View>
  );
}

export function SectionCard({
  title,
  subtitle,
  icon,
  actionLabel,
  onAction,
  children,
  style,
  tone = 'surface',
}: {
  title?: string;
  subtitle?: string;
  icon?: GastronomyIconName;
  actionLabel?: string;
  onAction?: () => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: 'surface' | 'secondary';
}) {
  const { palette } = useDuChef();
  return (
    <View
      style={[
        styles.sectionCard,
        {
          backgroundColor: tone === 'surface' ? palette.surface : palette.surfaceSecondary,
          borderColor: palette.border,
        },
        style,
      ]}
    >
      {title ? (
        <View style={styles.sectionCardHeader}>
          {icon ? (
            <View style={[styles.sectionIcon, { backgroundColor: palette.primarySoft }]}>
              <SemanticIcon name={icon} size={18} color={palette.primary} />
            </View>
          ) : null}
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.sectionCardTitle, { color: palette.text }]}>{title}</Text>
            {subtitle ? (
              <Text style={[styles.sectionCardSub, { color: palette.textSecondary }]}>
                {subtitle}
              </Text>
            ) : null}
          </View>
          {actionLabel && onAction ? (
            <Pressable onPress={onAction} accessibilityRole="button" hitSlop={8}>
              <Text style={[styles.sectionAction, { color: palette.primary }]}>{actionLabel}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function StatTile({
  label,
  value,
  hint,
  icon,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: GastronomyIconName;
  tone?: 'neutral' | 'primary' | 'success' | 'warning' | 'danger';
}) {
  const { palette } = useDuChef();
  const colorMap = {
    neutral: palette.text,
    primary: palette.primary,
    success: palette.success,
    warning: palette.warning,
    danger: palette.danger,
  };
  const softMap = {
    neutral: palette.surfaceSecondary,
    primary: palette.primarySoft,
    success: palette.successSoft,
    warning: palette.warningSoft,
    danger: palette.dangerSoft,
  };
  return (
    <View
      style={[
        styles.statTile,
        { backgroundColor: palette.surface, borderColor: palette.border },
      ]}
    >
      <View style={styles.statTop}>
        <Text style={[styles.statLabel, { color: palette.textMuted }]} numberOfLines={1}>
          {label}
        </Text>
        {icon ? (
          <View style={[styles.statIcon, { backgroundColor: softMap[tone] }]}>
            <SemanticIcon name={icon} size={14} color={colorMap[tone]} />
          </View>
        ) : null}
      </View>
      <Text style={[styles.statValue, { color: colorMap[tone] }]} numberOfLines={1}>
        {value}
      </Text>
      {hint ? (
        <Text style={[styles.statHint, { color: palette.textMuted }]} numberOfLines={2}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

export function TwoColumn({
  main,
  aside,
  asideWidth = 360,
  gap = 20,
}: {
  main: React.ReactNode;
  aside: React.ReactNode;
  asideWidth?: number;
  gap?: number;
}) {
  const { isDesktop } = useResponsive();
  if (!isDesktop) {
    return (
      <View style={{ gap }}>
        {main}
        {aside}
      </View>
    );
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap }}>
      <View style={{ flex: 1, minWidth: 0 }}>{main}</View>
      <View style={{ width: asideWidth, flexShrink: 0 }}>{aside}</View>
    </View>
  );
}

export function DemoBadge({ label = 'Demonstração' }: { label?: string }) {
  const { palette } = useDuChef();
  return (
    <View style={[styles.demoBadge, { backgroundColor: palette.warningSoft }]}>
      <Ionicons name="flask-outline" size={12} color={palette.warning} />
      <Text style={[styles.demoBadgeText, { color: palette.warning }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pageHeader: {
    gap: 8,
    marginBottom: 18,
  },
  pageHeaderMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: {
    fontFamily: Fonts.bold,
    fontSize: Typography.overline.fontSize,
    letterSpacing: Typography.overline.letterSpacing,
  },
  pageTitle: {
    fontFamily: Fonts.bold,
    fontSize: Typography.h1.fontSize,
    lineHeight: Typography.h1.lineHeight,
    letterSpacing: Typography.h1.letterSpacing,
  },
  pageSub: {
    fontFamily: Fonts.regular,
    fontSize: Typography.bodySmall.fontSize,
    lineHeight: Typography.bodySmall.lineHeight,
    marginTop: 2,
  },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerRightPhone: { flexWrap: 'wrap', alignSelf: 'flex-start' },
  sectionCard: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  sectionCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sectionIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionCardTitle: { fontFamily: Fonts.bold, fontSize: Typography.h3.fontSize },
  sectionCardSub: {
    fontFamily: Fonts.regular,
    fontSize: Typography.caption.fontSize,
    marginTop: 1,
  },
  sectionAction: { fontFamily: Fonts.semiBold, fontSize: 13 },
  statTile: {
    borderRadius: Radii.md,
    borderWidth: 1,
    padding: 13,
    gap: 4,
  },
  statTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  statLabel: { fontFamily: Fonts.medium, fontSize: 12.5, flex: 1 },
  statIcon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: { fontFamily: Fonts.bold, fontSize: 21, letterSpacing: -0.3 },
  statHint: { fontFamily: Fonts.regular, fontSize: 12, lineHeight: 16 },
  demoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
    alignSelf: 'flex-start',
  },
  demoBadgeText: { fontFamily: Fonts.semiBold, fontSize: 11 },
});
