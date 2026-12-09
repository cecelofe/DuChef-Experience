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
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, Radii, Shadows } from '@/src/theme/tokens';

export function Button({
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
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  icon?: keyof typeof Ionicons.glyphMap;
  iconRight?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { palette } = useDuChef();
  const isDisabled = disabled || loading;

  const bg =
    variant === 'primary'
      ? palette.primary
      : variant === 'secondary'
        ? palette.surfaceSecondary
        : variant === 'danger'
          ? palette.danger
          : 'transparent';

  const textColor =
    variant === 'primary'
      ? palette.primaryText
      : variant === 'danger'
        ? '#FFFFFF'
        : variant === 'ghost'
          ? palette.primary
          : palette.text;

  const borderColor = variant === 'outline' ? palette.borderStrong : 'transparent';
  const padV = size === 'sm' ? 9 : size === 'lg' ? 15 : 12;
  const padH = size === 'sm' ? 14 : size === 'lg' ? 22 : 18;
  const fontSize = size === 'sm' ? 13 : size === 'lg' ? 16 : 15;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg,
          borderColor,
          borderWidth: variant === 'outline' ? 1 : 0,
          paddingVertical: padV,
          paddingHorizontal: padH,
          opacity: isDisabled ? 0.48 : pressed ? 0.85 : 1,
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

export function SectionTitle({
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
          <Text style={[styles.sectionSub, { color: palette.textSecondary }]}>{subtitle}</Text>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
          <Text style={[styles.sectionAction, { color: palette.primary }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  icon,
  accessibilityLabel,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  accessibilityLabel?: string;
}) {
  const { palette } = useDuChef();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? palette.primary : palette.surfaceSecondary,
          borderColor: selected ? palette.primary : palette.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={15}
          color={selected ? palette.primaryText : palette.textSecondary}
        />
      ) : null}
      <Text
        style={[
          styles.chipText,
          { color: selected ? palette.primaryText : palette.text },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function StatusPill({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
}) {
  const { palette } = useDuChef();
  const map = {
    primary: { bg: palette.primarySoft, text: palette.primary },
    success: { bg: palette.successSoft, text: palette.success },
    warning: { bg: palette.warningSoft, text: palette.warning },
    danger: { bg: palette.dangerSoft, text: palette.danger },
    info: { bg: palette.infoSoft, text: palette.info },
    neutral: { bg: palette.surfaceSecondary, text: palette.textSecondary },
  }[tone];

  return (
    <View style={[styles.pill, { backgroundColor: map.bg }]}>
      <Text style={[styles.pillText, { color: map.text }]}>{label}</Text>
    </View>
  );
}

export function InputField({
  label,
  style,
  ...props
}: TextInputProps & { label?: string }) {
  const { palette } = useDuChef();
  return (
    <View style={{ gap: 6 }}>
      {label ? (
        <Text style={[styles.inputLabel, { color: palette.text }]}>{label}</Text>
      ) : null}
      <TextInput
        placeholderTextColor={palette.textMuted}
        style={[
          styles.input,
          {
            backgroundColor: palette.surfaceSecondary,
            borderColor: palette.border,
            color: palette.text,
          },
          style,
        ]}
        {...props}
      />
    </View>
  );
}

export function CleanImage({
  uri,
  style,
  label,
}: {
  uri: string;
  style?: StyleProp<ImageStyle>;
  label?: string;
}) {
  const { palette } = useDuChef();
  const [errored, setErrored] = useState(false);
  const [lastUri, setLastUri] = useState(uri);
  if (uri !== lastUri) {
    setLastUri(uri);
    setErrored(false);
  }

  if (errored || !uri) {
    return (
      <View
        testID="image-fallback"
        accessibilityLabel={label ? `Imagem indisponível de ${label}` : 'Imagem indisponível'}
        style={[
          style as StyleProp<ViewStyle>,
          {
            backgroundColor: palette.surfaceSecondary,
            borderWidth: 1,
            borderColor: palette.border,
            alignItems: 'center',
            justifyContent: 'center',
            padding: 10,
          },
        ]}
      >
        <Ionicons name="restaurant-outline" size={24} color={palette.primary} />
        {label ? (
          <Text
            style={{
              fontFamily: Fonts.medium,
              fontSize: 13,
              color: palette.textSecondary,
              marginTop: 4,
              textAlign: 'center',
            }}
            numberOfLines={2}
          >
            {label}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={[{ backgroundColor: palette.surfaceSecondary }, style]}
      resizeMode="cover"
      accessibilityLabel={label}
      onError={() => setErrored(true)}
    />
  );
}

export function ErrorBanner({
  title,
  message,
  tone = 'error',
}: {
  title: string;
  message?: string;
  tone?: 'error' | 'warning';
}) {
  const { palette } = useDuChef();
  const bg = tone === 'warning' ? palette.warningSoft : palette.dangerSoft;
  const fg = tone === 'warning' ? palette.warning : palette.danger;
  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.errorBanner,
        { backgroundColor: bg, borderColor: fg },
      ]}
    >
      <Ionicons
        name={tone === 'warning' ? 'alert-circle-outline' : 'close-circle-outline'}
        size={20}
        color={fg}
      />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.errorBannerTitle, { color: fg }]}>{title}</Text>
        {message ? (
          <Text style={[styles.errorBannerMsg, { color: palette.text }]}>{message}</Text>
        ) : null}
      </View>
    </View>
  );
}

export function Divider() {
  const { palette } = useDuChef();
  return <View style={{ height: 1, backgroundColor: palette.border, width: '100%' }} />;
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
        styles.emptyBox,
        { backgroundColor: palette.surfaceSecondary, borderColor: palette.border },
      ]}
    >
      <Ionicons name={icon} size={32} color={palette.primary} />
      <Text style={[styles.emptyTitle, { color: palette.text }]}>{title}</Text>
      <Text style={[styles.emptyDesc, { color: palette.textSecondary }]}>{description}</Text>
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} size="sm" style={{ marginTop: 6 }} />
      ) : null}
    </View>
  );
}

export function SkeletonCard() {
  const { palette } = useDuChef();
  const [opacity] = useState(() => new Animated.Value(0.45));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.9, duration: 650, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 650, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        { backgroundColor: palette.surfaceSecondary, borderColor: palette.border, opacity },
      ]}
    />
  );
}

export function ToastBanner() {
  const { toast, dismissToast, palette } = useDuChef();
  const insets = useSafeAreaInsets();
  if (!toast) return null;

  const iconColor =
    toast.variant === 'error'
      ? '#FCA5A5'
      : toast.variant === 'warning'
        ? '#FCD34D'
        : '#86EFAC';

  return (
    <View pointerEvents="box-none" style={[styles.toastAnchor, { top: Math.max(insets.top + 10, 16) }]}>
      <Pressable
        onPress={dismissToast}
        style={[
          styles.toastCard,
          { backgroundColor: palette.mode === 'dark' ? '#1E2522' : '#111816' },
          Shadows.elevated,
        ]}
      >
        <Ionicons
          name={toast.variant === 'error' ? 'alert-circle' : 'checkmark-circle'}
          size={20}
          color={iconColor}
        />
        <View style={{ flex: 1 }}>
          <Text style={styles.toastTitle}>{toast.title}</Text>
          {toast.message ? <Text style={styles.toastMsg}>{toast.message}</Text> : null}
        </View>
        <Ionicons name="close" size={18} color="#9CA3AF" />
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
    fontFamily: Fonts.semiBold,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    letterSpacing: -0.3,
  },
  sectionSub: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    marginTop: 2,
  },
  sectionAction: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  chipText: {
    fontFamily: Fonts.medium,
    fontSize: 13.5,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    alignSelf: 'flex-start',
  },
  pillText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12.5,
  },
  inputLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 13.5,
  },
  input: {
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: Fonts.regular,
    fontSize: 15,
  },
  emptyBox: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontFamily: Fonts.bold,
    fontSize: 17,
    textAlign: 'center',
  },
  emptyDesc: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 320,
  },
  skeleton: {
    height: 220,
    borderRadius: Radii.lg,
    borderWidth: 1,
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
    maxWidth: 440,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: Radii.md,
  },
  toastTitle: {
    color: '#FFFFFF',
    fontFamily: Fonts.semiBold,
    fontSize: 14,
  },
  toastMsg: {
    color: '#D1D5DB',
    fontFamily: Fonts.regular,
    fontSize: 13,
    marginTop: 2,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 13,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  errorBannerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 14,
  },
  errorBannerMsg: {
    fontFamily: Fonts.regular,
    fontSize: 13.5,
    lineHeight: 19,
  },
});
