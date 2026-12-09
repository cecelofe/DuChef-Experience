import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import React, { ReactNode, useMemo } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CleanImage } from '@/src/components/ui/CleanPrimitives';
import { SemanticIcon, semanticIconForCategory } from '@/src/components/ui/GastronomyIcon';
import { useDuChef } from '@/src/store/DuChefContext';
import { Category, Chef } from '@/src/types/duchef';
import { formatBRL } from '@/src/theme/tokens';
import { PremiumGlass, PremiumGlassGroup } from './glass';
import {
  getPremiumTheme,
  PremiumRadius,
  PremiumShadow,
  PremiumSpacing,
  PremiumTheme,
  PremiumType,
} from './tokens';

export function usePremiumTheme(): PremiumTheme {
  const { palette } = useDuChef();
  return useMemo(() => getPremiumTheme(palette.mode), [palette.mode]);
}

export function usePremiumLayout() {
  const { width } = useWindowDimensions();
  return {
    width,
    isCompact: width < 480,
    isTablet: width >= 768 && width < 1180,
    isDesktop: width >= 1180,
    gutter: width >= 1180 ? PremiumSpacing.desktop : width >= 768 ? PremiumSpacing.tablet : PremiumSpacing.screen,
  };
}

export function PremiumScreen({
  children,
  contentContainerStyle,
  hideScroll = false,
}: {
  children: ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
  hideScroll?: boolean;
}) {
  const theme = usePremiumTheme();
  const { gutter } = usePremiumLayout();
  const insets = useSafeAreaInsets();
  if (hideScroll) return <View style={{ flex: 1, backgroundColor: theme.background }}>{children}</View>;
  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          {
            paddingHorizontal: gutter,
            paddingTop: Math.max(insets.top + 12, 24),
            paddingBottom: Platform.OS === 'ios' ? Math.max(insets.bottom + 146, 164) : Math.max(insets.bottom + 32, 40),
            width: '100%',
            maxWidth: 1320,
            alignSelf: 'center',
          },
          contentContainerStyle,
        ]}
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function PremiumPressable({
  children,
  onPress,
  style,
  label,
  disabled = false,
  haptic = false,
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle> | ((state: { pressed: boolean }) => StyleProp<ViewStyle>);
  label?: string;
  disabled?: boolean;
  haptic?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        if (haptic) Haptics.selectionAsync().catch(() => {});
        onPress?.();
      }}
      style={({ pressed }) => [
        typeof style === 'function' ? style({ pressed }) : style,
        pressed && !disabled ? { opacity: 0.88, transform: [{ scale: 0.985 }] } : null,
      ]}
    >
      {children}
    </Pressable>
  );
}

export function PremiumIconButton({
  icon,
  onPress,
  label,
  badge,
  glass = true,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  label: string;
  badge?: number;
  glass?: boolean;
}) {
  const theme = usePremiumTheme();
  return (
    <PremiumPressable onPress={onPress} label={label} haptic>
      {glass && !theme.mode.includes('dark') ? (
        <PremiumGlass interactive style={[styles.iconButton, { borderColor: theme.border, backgroundColor: theme.mode === 'dark' ? 'rgba(20,27,22,0.72)' : 'rgba(255,253,248,0.82)' }]}>
          <Ionicons name={icon} size={20} color={theme.text} />
          {badge && badge > 0 ? <Badge value={badge} /> : null}
        </PremiumGlass>
      ) : (
        <View
          style={[
            styles.iconButton,
            {
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
              borderWidth: StyleSheet.hairlineWidth,
            },
          ]}
        >
          <Ionicons name={icon} size={20} color={theme.text} />
          {badge && badge > 0 ? <Badge value={badge} /> : null}
        </View>
      )}
    </PremiumPressable>
  );
}

export function Badge({ value }: { value: number }) {
  const theme = usePremiumTheme();
  return (
    <View style={[styles.badge, { backgroundColor: theme.primary }]}>
      <Text style={[styles.badgeText, { color: theme.primaryText }]}>{value > 9 ? '9+' : value}</Text>
    </View>
  );
}

export function PremiumButton({
  label,
  onPress,
  icon,
  variant = 'primary',
  disabled = false,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  variant?: 'primary' | 'secondary' | 'glass';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = usePremiumTheme();
  const inner = (
    <View style={styles.buttonInner}>
      {icon ? (
        <Ionicons name={icon} size={18} color={variant === 'primary' ? theme.primaryText : theme.text} />
      ) : null}
      <Text
        style={[
          styles.buttonText,
          { color: variant === 'primary' ? theme.primaryText : theme.text },
        ]}
      >
        {label}
      </Text>
    </View>
  );
  if (variant === 'glass') {
    return (
      <PremiumPressable onPress={onPress} disabled={disabled} style={style} haptic>
        <PremiumGlass interactive style={styles.button}>
          {inner}
        </PremiumGlass>
      </PremiumPressable>
    );
  }
  return (
    <PremiumPressable onPress={onPress} disabled={disabled} style={style} haptic>
      <View
        style={[
          styles.button,
          {
            backgroundColor: variant === 'primary' ? theme.primary : theme.surfaceElevated,
            borderWidth: variant === 'secondary' ? StyleSheet.hairlineWidth : 0,
            borderColor: theme.border,
          },
          disabled ? { opacity: 0.45 } : null,
        ]}
      >
        {inner}
      </View>
    </PremiumPressable>
  );
}

export function PremiumHeader({
  location,
  onLocation,
  onNotifications,
  onCart,
  cartCount,
  notificationCount,
  action,
}: {
  location: string;
  onLocation: () => void;
  onNotifications: () => void;
  onCart: () => void;
  cartCount: number;
  notificationCount: number;
  action?: ReactNode;
}) {
  const theme = usePremiumTheme();
  return (
    <View style={styles.header}>
      <PremiumPressable onPress={onLocation} label="Alterar localização" style={{ flex: 1 }}>
        <View style={{ gap: 3 }}>
          <Text maxFontSizeMultiplier={1.25} style={[styles.headerKicker, { color: theme.gold }]}>ENTREGAR EM</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Ionicons name="location" size={15} color={theme.primary} />
            <Text maxFontSizeMultiplier={1.2} style={[styles.headerLocation, { color: theme.text }]} numberOfLines={2}>
              {location}
            </Text>
            <Ionicons name="chevron-down" size={14} color={theme.textMuted} />
          </View>
        </View>
      </PremiumPressable>
      {action}
      <PremiumGlassGroup style={{ gap: 8 }}>
        <PremiumIconButton icon="notifications-outline" onPress={onNotifications} label="Notificações" badge={notificationCount} />
        <PremiumIconButton icon="bag-handle-outline" onPress={onCart} label="Sacola" badge={cartCount} />
      </PremiumGlassGroup>
    </View>
  );
}

export function PremiumSearch({
  value,
  onChangeText,
  onSubmit,
  placeholder = 'Buscar chef, cozinha ou experiência',
  right,
}: {
  value: string;
  onChangeText: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  right?: ReactNode;
}) {
  const theme = usePremiumTheme();
  return (
    <View style={[styles.search, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}>
      <Ionicons name="search" size={20} color={theme.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        returnKeyType="search"
        placeholder={placeholder}
        placeholderTextColor={theme.textMuted}
        style={[styles.searchInput, { color: theme.text }]}
        accessibilityLabel="Buscar"
        maxFontSizeMultiplier={1.4}
      />
      {right}
    </View>
  );
}

export function PremiumSectionHeader({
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
  const theme = usePremiumTheme();
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1, gap: 3 }}>
        <Text maxFontSizeMultiplier={1.35} style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>
        {subtitle ? <Text maxFontSizeMultiplier={1.5} style={[styles.sectionSubtitle, { color: theme.textSecondary }]}>{subtitle}</Text> : null}
      </View>
      {actionLabel && onAction ? (
        <PremiumPressable onPress={onAction} label={actionLabel}>
          <View style={styles.sectionAction}>
            <Text style={[styles.sectionActionText, { color: theme.primary }]}>{actionLabel}</Text>
            <Ionicons name="chevron-forward" size={14} color={theme.primary} />
          </View>
        </PremiumPressable>
      ) : null}
    </View>
  );
}

export function PremiumCategoryRail({
  categories,
  onSelect,
  onAll,
  selectedId,
}: {
  categories: Category[];
  onSelect: (category: Category) => void;
  onAll: () => void;
  selectedId?: string;
}) {
  const theme = usePremiumTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRail}>
      <PremiumPressable onPress={onAll} label="Todas as categorias">
        <View style={styles.categoryItem}>
          <View style={[styles.categoryGlyph, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}>
            <Ionicons name="grid-outline" size={24} color={theme.primary} />
          </View>
          <Text style={[styles.categoryLabel, { color: theme.text }]}>Tudo</Text>
        </View>
      </PremiumPressable>
      {categories.map((category) => {
        const selected = selectedId === category.id;
        return (
          <PremiumPressable key={category.id} onPress={() => onSelect(category)} label={category.name}>
            <View style={styles.categoryItem}>
              <View
                style={[
                  styles.categoryGlyph,
                  {
                    backgroundColor: selected ? theme.primary : theme.surfaceElevated,
                    borderColor: selected ? theme.primary : theme.border,
                  },
                ]}
              >
                <SemanticIcon
                  name={semanticIconForCategory(category.id)}
                  size={23}
                  color={selected ? theme.primaryText : theme.primary}
                />
              </View>
              <Text maxFontSizeMultiplier={1.2} style={[styles.categoryLabel, { color: theme.text }]} numberOfLines={2}>
                {category.shortName}
              </Text>
            </View>
          </PremiumPressable>
        );
      })}
    </ScrollView>
  );
}

export function PremiumChefCard({
  chef,
  onPress,
  variant = 'rail',
  width,
}: {
  chef: Chef;
  onPress: () => void;
  variant?: 'rail' | 'grid' | 'list';
  width?: number;
}) {
  const theme = usePremiumTheme();
  const { favoriteChefIds, toggleFavoriteChef } = useDuChef();
  const favorite = favoriteChefIds.includes(chef.id);
  if (variant === 'list') {
    return (
      <PremiumPressable onPress={onPress} label={`Abrir perfil de ${chef.name}`}>
        <View style={[styles.listCard, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}>
          <CleanImage uri={chef.coverImage} style={styles.listPhoto} label={chef.name} />
          <View style={styles.listBody}>
            <Text maxFontSizeMultiplier={1.35} style={[styles.cardName, { color: theme.text }]} numberOfLines={1}>
              {chef.name}
            </Text>
            <Text style={[styles.cardSpecialty, { color: theme.textSecondary }]} numberOfLines={1}>
              {chef.specialty}
            </Text>
            <View style={styles.metaRow}>
              <Ionicons name="star" size={13} color={theme.gold} />
              <Text style={[styles.metaText, { color: theme.text }]}>{chef.rating.toFixed(2)}</Text>
              <Text style={{ color: theme.textMuted }}>·</Text>
              <Text style={[styles.metaText, { color: theme.textSecondary }]}>{chef.distanceKm.toFixed(1)} km</Text>
            </View>
            <Text style={[styles.price, { color: theme.primary }]}>
              {formatBRL(chef.startingPrice)}
              <Text style={[styles.priceUnit, { color: theme.textMuted }]}> /pessoa</Text>
            </Text>
          </View>
          <Pressable
            onPress={(event) => {
              event.stopPropagation();
              toggleFavoriteChef(chef.id);
            }}
            accessibilityLabel={favorite ? 'Remover dos favoritos' : 'Favoritar chef'}
            hitSlop={12}
          >
            <Ionicons name={favorite ? 'heart' : 'heart-outline'} size={22} color={favorite ? theme.danger : theme.textMuted} />
          </Pressable>
        </View>
      </PremiumPressable>
    );
  }
  return (
    <PremiumPressable
      onPress={onPress}
      label={`Abrir perfil de ${chef.name}`}
      style={[styles.imageCard, { width: width ?? (variant === 'grid' ? '100%' : 248) }]}
    >
      <View style={styles.imageCardPhoto}>
        <CleanImage uri={chef.coverImage} style={styles.imageCardImage} label={chef.name} />
        <LinearGradient colors={['transparent', 'rgba(6,12,8,0.12)', 'rgba(6,12,8,0.86)']} style={StyleSheet.absoluteFill} />
        <Pressable
          onPress={(event) => {
            event.stopPropagation();
            toggleFavoriteChef(chef.id);
          }}
          accessibilityLabel={favorite ? 'Remover dos favoritos' : 'Favoritar chef'}
          style={styles.favorite}
        >
          <Ionicons name={favorite ? 'heart' : 'heart-outline'} size={19} color={favorite ? '#FFB4AB' : '#FFFDF8'} />
        </Pressable>
        <View style={styles.imageCardMeta}>
          <View style={styles.ratingPill}>
            <Ionicons name="star" size={12} color="#F2C98A" />
            <Text style={styles.ratingText}>{chef.rating.toFixed(2)}</Text>
          </View>
          {chef.availableToday ? (
            <View style={styles.todayPill}>
              <View style={styles.todayDot} />
              <Text style={styles.todayText}>Hoje</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.imageCardCaption}>
          <Text maxFontSizeMultiplier={1.3} style={styles.imageCardName} numberOfLines={1}>{chef.name}</Text>
          <Text style={styles.imageCardSpecialty} numberOfLines={1}>{chef.specialty}</Text>
        </View>
      </View>
      <View style={styles.imageCardFooter}>
        <Text style={[styles.imageCardPrice, { color: theme.text }]}>
          {formatBRL(chef.startingPrice)}
          <Text style={[styles.priceUnit, { color: theme.textMuted }]}> /pessoa</Text>
        </Text>
        <Text style={[styles.metaText, { color: theme.textSecondary }]}>{chef.distanceKm.toFixed(1)} km</Text>
      </View>
    </PremiumPressable>
  );
}

export function PremiumSheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}) {
  const theme = usePremiumTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <View style={styles.sheetHeader}>
          <View style={{ width: 36 }} />
          <Text style={[styles.sheetTitle, { color: theme.text }]}>{title}</Text>
          <Pressable onPress={onClose} accessibilityLabel="Fechar" style={[styles.sheetClose, { backgroundColor: theme.surfaceMuted }]}>
            <Ionicons name="close" size={18} color={theme.text} />
          </Pressable>
        </View>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: PremiumSpacing.screen, paddingBottom: insets.bottom + 28 }}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

export function PremiumPill({ label, tone = 'neutral' }: { label: string; tone?: 'success' | 'warning' | 'neutral' | 'gold' }) {
  const theme = usePremiumTheme();
  const background =
    tone === 'success' ? theme.primarySoft : tone === 'warning' ? theme.goldSoft : tone === 'gold' ? theme.goldSoft : theme.surfaceMuted;
  const color = tone === 'success' ? theme.success : tone === 'warning' || tone === 'gold' ? theme.gold : theme.textSecondary;
  return (
    <View style={[styles.pill, { backgroundColor: background }]}>
      <Text style={[styles.pillText, { color }]}>{label}</Text>
    </View>
  );
}

export function PremiumExperienceCard({
  title,
  subtitle,
  image,
  price,
  onPress,
  width,
}: {
  title: string;
  subtitle: string;
  image: string;
  price: number;
  onPress: () => void;
  width?: number;
}) {
  const theme = usePremiumTheme();
  return (
    <PremiumPressable onPress={onPress} label={`Abrir experiência ${title}`} style={[styles.experienceCard, { width: width ?? 286 }]}>
      <View style={styles.experiencePhoto}>
        <CleanImage uri={image} style={styles.experienceImage} label={title} />
        <LinearGradient colors={['transparent', 'rgba(6,12,8,0.78)']} style={StyleSheet.absoluteFill} />
        <View style={styles.experienceText}>
          <Text style={styles.experienceTitle} numberOfLines={2}>{title}</Text>
          <Text style={styles.experienceSubtitle} numberOfLines={1}>{subtitle}</Text>
        </View>
      </View>
      <View style={styles.experienceFooter}>
        <Text style={[styles.metaText, { color: theme.textSecondary }]}>A partir de</Text>
        <Text style={[styles.experiencePrice, { color: theme.text }]}>{formatBRL(price)}</Text>
      </View>
    </PremiumPressable>
  );
}

export function PremiumActiveOrder({
  code,
  status,
  title,
  onPress,
}: {
  code: string;
  status: string;
  title: string;
  onPress: () => void;
}) {
  const theme = usePremiumTheme();
  return (
    <PremiumPressable onPress={onPress} label="Acompanhar pedido ativo">
      <View style={[styles.activeOrder, { backgroundColor: theme.primary }]}>
        <View style={[styles.activeIcon, { backgroundColor: 'rgba(255,253,248,0.16)' }]}>
          <Ionicons name="navigate" size={21} color={theme.primaryText} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.activeKicker, { color: 'rgba(255,253,248,0.74)' }]}>PEDIDO ATIVO · {code}</Text>
          <Text style={[styles.activeTitle, { color: theme.primaryText }]} numberOfLines={1}>{title}</Text>
          <Text style={[styles.activeStatus, { color: 'rgba(255,253,248,0.82)' }]}>{status}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={theme.primaryText} />
      </View>
    </PremiumPressable>
  );
}

export function PremiumAvatar({ uri, size = 44, label }: { uri?: string; size?: number; label?: string }) {
  const theme = usePremiumTheme();
  if (!uri) {
    return (
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: theme.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ ...PremiumType.h3, color: theme.primary }}>{(label ?? 'D').slice(0, 1)}</Text>
      </View>
    );
  }
  return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
}

const styles = StyleSheet.create({
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { ...PremiumType.caption, fontSize: 9, lineHeight: 11, fontWeight: '700' },
  button: { minHeight: 52, borderRadius: 26, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center' },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  buttonText: { ...PremiumType.h3, fontWeight: '700' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerKicker: { ...PremiumType.kicker, fontSize: 9.5 },
  headerLocation: { ...PremiumType.subhead, fontWeight: '700', maxWidth: 180 },
  search: {
    height: 52,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...PremiumShadow.card,
  },
  searchInput: { ...PremiumType.body, flex: 1, paddingVertical: 0 },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  sectionTitle: { ...PremiumType.h2 },
  sectionSubtitle: { ...PremiumType.subhead },
  sectionAction: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingBottom: 2 },
  sectionActionText: { ...PremiumType.subhead, fontWeight: '700' },
  categoryRail: { gap: 14, paddingRight: 20 },
  categoryItem: { width: 66, alignItems: 'center', gap: 6 },
  categoryGlyph: {
    width: 54,
    height: 54,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    ...PremiumShadow.card,
  },
  categoryLabel: { ...PremiumType.caption, fontSize: 11, textAlign: 'center', minHeight: 28 },
  imageCard: { gap: 9 },
  imageCardPhoto: { height: 286, borderRadius: PremiumRadius.lg, overflow: 'hidden', backgroundColor: '#D9D3C7' },
  imageCardImage: { width: '100%', height: '100%' },
  favorite: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(10,16,12,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageCardMeta: { position: 'absolute', top: 13, left: 12, flexDirection: 'row', gap: 7 },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(10,16,12,0.34)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: PremiumRadius.pill,
  },
  ratingText: { ...PremiumType.caption, color: '#FFFDF8', fontSize: 11.5 },
  todayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,253,248,0.88)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: PremiumRadius.pill,
  },
  todayDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#2F6B4B' },
  todayText: { ...PremiumType.caption, color: '#1E4D3A', fontSize: 10.5, fontWeight: '700' },
  imageCardCaption: { position: 'absolute', left: 14, right: 14, bottom: 14, gap: 2 },
  imageCardName: { ...PremiumType.h2, color: '#FFFDF8', fontSize: 20 },
  imageCardSpecialty: { ...PremiumType.caption, color: 'rgba(255,253,248,0.82)' },
  imageCardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  imageCardPrice: { ...PremiumType.bodyStrong },
  priceUnit: { ...PremiumType.caption, fontWeight: '400' },
  listCard: {
    minHeight: 116,
    borderRadius: PremiumRadius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    padding: 10,
    ...PremiumShadow.card,
  },
  listPhoto: { width: 96, height: 96, borderRadius: 16 },
  listBody: { flex: 1, gap: 3 },
  cardName: { ...PremiumType.h3, fontSize: 16 },
  cardSpecialty: { ...PremiumType.caption },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  metaText: { ...PremiumType.caption, fontSize: 11.5 },
  price: { ...PremiumType.subhead, fontWeight: '700', marginTop: 3 },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: PremiumSpacing.screen,
    paddingTop: 18,
    paddingBottom: 14,
  },
  sheetTitle: { ...PremiumType.h3, fontSize: 16 },
  sheetClose: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  pill: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: PremiumRadius.pill, alignSelf: 'flex-start' },
  pillText: { ...PremiumType.caption, fontSize: 10.5, fontWeight: '700' },
  experienceCard: { gap: 7 },
  experiencePhoto: { height: 180, borderRadius: PremiumRadius.lg, overflow: 'hidden', backgroundColor: '#D9D3C7' },
  experienceImage: { width: '100%', height: '100%' },
  experienceText: { position: 'absolute', left: 14, right: 14, bottom: 14, gap: 2 },
  experienceTitle: { ...PremiumType.h3, color: '#FFFDF8', fontSize: 17 },
  experienceSubtitle: { ...PremiumType.caption, color: 'rgba(255,253,248,0.82)' },
  experienceFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  experiencePrice: { ...PremiumType.bodyStrong },
  activeOrder: {
    borderRadius: PremiumRadius.lg,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...PremiumShadow.floating,
  },
  activeIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  activeKicker: { ...PremiumType.kicker, fontSize: 9.5 },
  activeTitle: { ...PremiumType.h3, fontSize: 16 },
  activeStatus: { ...PremiumType.caption },
});
