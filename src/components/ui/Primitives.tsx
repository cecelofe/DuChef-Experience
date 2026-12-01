import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  ImageStyle,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, Radii, Shadows, Spacing } from '@/src/theme/tokens';

interface DuButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'gold' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  icon?: keyof typeof Ionicons.glyphMap;
  iconRight?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function DuButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  loading,
  disabled,
  fullWidth,
  style,
  accessibilityLabel,
}: DuButtonProps) {
  const { palette } = useDuChef();
  const isDisabled = disabled || loading;

  const bg =
    variant === 'primary'
      ? palette.forest
      : variant === 'gold'
        ? palette.champagne
        : variant === 'danger'
          ? palette.danger
          : 'transparent';

  const textColor =
    variant === 'primary'
      ? palette.textOnForest
      : variant === 'gold'
        ? palette.textOnGold
        : variant === 'danger'
          ? '#FFFFFF'
          : variant === 'outline'
            ? palette.text
            : palette.primary;

  const borderColor =
    variant === 'outline'
      ? palette.borderStrong
      : variant === 'primary'
        ? palette.forest
        : 'transparent';

  const padV = size === 'sm' ? 8 : size === 'lg' ? 15 : 12;
  const padH = size === 'sm' ? 14 : size === 'lg' ? 22 : 18;
  const fontSize = size === 'sm' ? 13 : size === 'lg' ? 16 : 14;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg,
          borderColor,
          borderWidth: variant === 'outline' ? 1 : 0,
          paddingVertical: padV,
          paddingHorizontal: padH,
          opacity: isDisabled ? 0.5 : pressed ? 0.86 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
          width: fullWidth ? '100%' : undefined,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={fontSize + 3} color={textColor} /> : null}
          <Text style={[styles.buttonText, { color: textColor, fontSize }]} numberOfLines={1}>
            {label}
          </Text>
          {iconRight ? <Ionicons name={iconRight} size={fontSize + 2} color={textColor} /> : null}
        </>
      )}
    </Pressable>
  );
}

export function DuCard({
  children,
  style,
  elevated = false,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  elevated?: boolean;
}) {
  const { palette } = useDuChef();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.card,
          borderColor: palette.border,
        },
        elevated ? Shadows.elevated : Shadows.card,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function DuBadge({
  label,
  tone = 'gold',
  icon,
}: {
  label: string;
  tone?: 'gold' | 'forest' | 'success' | 'warning' | 'danger' | 'info' | 'muted';
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const { palette } = useDuChef();
  const stylesByTone = {
    gold: { bg: palette.champagneLight, text: palette.mode === 'dark' ? palette.champagne : '#7A5B26' },
    forest: { bg: palette.forest, text: palette.textOnForest },
    success: { bg: palette.successSoft, text: palette.success },
    warning: { bg: palette.warningSoft, text: palette.warning },
    danger: { bg: palette.dangerSoft, text: palette.danger },
    info: { bg: palette.infoSoft, text: palette.info },
    muted: { bg: palette.surfaceMuted, text: palette.textSecondary },
  }[tone];

  return (
    <View style={[styles.badge, { backgroundColor: stylesByTone.bg }]}>
      {icon ? <Ionicons name={icon} size={12} color={stylesByTone.text} /> : null}
      <Text style={[styles.badgeText, { color: stylesByTone.text }]}>{label}</Text>
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  icon,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const { palette } = useDuChef();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? palette.forest : palette.surface,
          borderColor: selected ? palette.forest : palette.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={14}
          color={selected ? palette.champagne : palette.textSecondary}
        />
      ) : null}
      <Text
        style={[
          styles.chipText,
          { color: selected ? palette.textOnForest : palette.textSecondary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { palette } = useDuChef();
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.sectionSubtitle, { color: palette.textMuted }]}>{subtitle}</Text>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={[styles.sectionAction, { color: palette.champagneDark }]}>
            {actionLabel} →
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function SmartImage({
  uri,
  style,
  fallbackLabel,
}: {
  uri: string;
  style?: StyleProp<ImageStyle>;
  fallbackLabel?: string;
}) {
  const { palette } = useDuChef();
  const [errored, setErrored] = useState(false);

  if (errored || !uri) {
    return (
      <View
        style={[
          style as StyleProp<ViewStyle>,
          {
            backgroundColor: palette.forest,
            alignItems: 'center',
            justifyContent: 'center',
            padding: 8,
          },
        ]}
      >
        <Ionicons name="restaurant-outline" size={24} color={palette.champagne} />
        {fallbackLabel ? (
          <Text
            style={{
              color: palette.ivory,
              fontFamily: Fonts.sansMedium,
              fontSize: 11,
              marginTop: 4,
              textAlign: 'center',
            }}
            numberOfLines={2}
          >
            {fallbackLabel}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={[{ backgroundColor: palette.surfaceMuted }, style]}
      resizeMode="cover"
      onError={() => setErrored(true)}
    />
  );
}

export function SkeletonBlock({
  height,
  width = '100%',
  radius = Radii.md,
  style,
}: {
  height: number;
  width?: number | `${number}%`;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { palette } = useDuChef();
  const [opacity] = useState(() => new Animated.Value(0.45));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.9, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          height,
          width,
          borderRadius: radius,
          backgroundColor: palette.surfaceMuted,
          opacity,
        },
        style,
      ]}
    />
  );
}

export function SkeletonChefCard() {
  const { palette } = useDuChef();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.card,
          borderColor: palette.border,
          padding: 0,
          overflow: 'hidden',
        },
      ]}
    >
      <SkeletonBlock height={160} radius={0} />
      <View style={{ padding: 14, gap: 8 }}>
        <SkeletonBlock height={18} width="65%" />
        <SkeletonBlock height={14} width="90%" />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
          <SkeletonBlock height={14} width="35%" />
          <SkeletonBlock height={14} width="25%" />
        </View>
      </View>
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { palette } = useDuChef();
  return (
    <View
      style={[
        styles.emptyState,
        { backgroundColor: palette.surface, borderColor: palette.border },
      ]}
    >
      <View style={[styles.emptyIconWrap, { backgroundColor: palette.champagneLight }]}>
        <Ionicons name={icon} size={28} color={palette.forest} />
      </View>
      <Text style={[styles.emptyTitle, { color: palette.text }]}>{title}</Text>
      <Text style={[styles.emptyDesc, { color: palette.textSecondary }]}>{description}</Text>
      {actionLabel && onAction ? (
        <DuButton
          label={actionLabel}
          onPress={onAction}
          variant="primary"
          size="sm"
          style={{ marginTop: 12 }}
        />
      ) : null}
    </View>
  );
}

export function MetricBarChart({
  data,
  valueFormatter,
}: {
  data: { label: string; value: number; highlight?: boolean }[];
  valueFormatter?: (v: number) => string;
}) {
  const { palette } = useDuChef();
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  return (
    <View style={styles.chartWrap}>
      {data.map((item) => {
        const pct = Math.max(12, Math.round((item.value / maxVal) * 100));
        return (
          <View key={item.label} style={styles.chartCol}>
            <Text style={[styles.chartVal, { color: palette.textMuted }]} numberOfLines={1}>
              {valueFormatter ? valueFormatter(item.value) : String(item.value)}
            </Text>
            <View style={[styles.chartTrack, { backgroundColor: palette.surfaceMuted }]}>
              <View
                style={[
                  styles.chartBar,
                  {
                    height: `${pct}%`,
                    backgroundColor: item.highlight ? palette.champagne : palette.forest,
                  },
                ]}
              />
            </View>
            <Text style={[styles.chartLabel, { color: palette.textSecondary }]}>{item.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

export function ToastOverlay() {
  const { toast, dismissToast, palette } = useDuChef();
  const insets = useSafeAreaInsets();
  if (!toast) return null;

  const iconMap = {
    success: { name: 'checkmark-circle' as const, color: palette.success },
    info: { name: 'information-circle' as const, color: palette.info },
    warning: { name: 'alert-circle' as const, color: palette.warning },
    error: { name: 'close-circle' as const, color: palette.danger },
  }[toast.variant];

  return (
    <View
      pointerEvents="box-none"
      style={[styles.toastAnchor, { top: Math.max(insets.top + 10, 18) }]}
    >
      <Pressable
        onPress={dismissToast}
        style={[
          styles.toastCard,
          {
            backgroundColor: palette.mode === 'dark' ? '#1C2824' : '#0F2E24',
            borderColor: palette.champagne,
          },
          Shadows.elevated,
        ]}
      >
        <Ionicons name={iconMap.name} size={22} color={palette.champagne} />
        <View style={{ flex: 1 }}>
          <Text style={styles.toastTitle}>{toast.title}</Text>
          {toast.message ? <Text style={styles.toastMsg}>{toast.message}</Text> : null}
        </View>
        <Ionicons name="close" size={18} color="rgba(250,248,244,0.65)" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: Radii.md,
  },
  buttonText: {
    fontFamily: Fonts.sansSemiBold,
    letterSpacing: 0.2,
  },
  card: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 0.2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  chipText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 12,
  },
  sectionTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 21,
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    marginTop: 2,
  },
  sectionAction: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    paddingBottom: 2,
  },
  emptyState: {
    alignItems: 'center',
    padding: 28,
    borderRadius: Radii.lg,
    borderWidth: 1,
    gap: 8,
  },
  emptyIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: Fonts.display,
    fontSize: 18,
    textAlign: 'center',
  },
  emptyDesc: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 320,
  },
  chartWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 156,
    gap: 10,
    paddingTop: 10,
  },
  chartCol: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
    gap: 6,
  },
  chartVal: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10,
  },
  chartTrack: {
    width: '72%',
    flex: 1,
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  chartBar: {
    width: '100%',
    borderRadius: 8,
  },
  chartLabel: {
    fontFamily: Fonts.sansMedium,
    fontSize: 11,
  },
  toastAnchor: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    alignItems: 'center',
  },
  toastCard: {
    width: '100%',
    maxWidth: 460,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  toastTitle: {
    color: '#FAF8F4',
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
  },
  toastMsg: {
    color: 'rgba(250,248,244,0.8)',
    fontFamily: Fonts.sans,
    fontSize: 12,
    marginTop: 2,
  },
});
