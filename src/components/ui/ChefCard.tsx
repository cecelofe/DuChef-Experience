import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii, Shadows } from '@/src/theme/tokens';
import { Chef } from '@/src/types/duchef';
import { DuBadge, SmartImage } from './Primitives';

interface ChefCardProps {
  chef: Chef;
  onPress: () => void;
  compact?: boolean;
  showCompare?: boolean;
}

export function ChefCard({ chef, onPress, compact = false, showCompare = false }: ChefCardProps) {
  const { palette, favoriteChefIds, toggleFavoriteChef, compareChefIds, toggleCompareChef } =
    useDuChef();
  const isFav = favoriteChefIds.includes(chef.id);
  const isCompared = compareChefIds.includes(chef.id);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Ver perfil de ${chef.name}`}
      style={({ pressed }) => [
        styles.card,
        {
          width: compact ? 270 : '100%',
          backgroundColor: palette.card,
          borderColor: isCompared ? palette.champagne : palette.border,
          borderWidth: isCompared ? 1.5 : 1,
          opacity: pressed ? 0.94 : 1,
        },
        Shadows.card,
      ]}
    >
      <View style={[styles.coverWrap, { height: compact ? 148 : 184 }]}>
        <SmartImage uri={chef.coverImage} style={styles.cover} fallbackLabel={chef.name} />
        <View style={styles.topRow}>
          <View style={styles.badgeStack}>
            {chef.verified ? (
              <DuBadge label="Verificado" tone="forest" icon="shield-checkmark" />
            ) : null}
            {chef.availableToday ? (
              <DuBadge label="Disponível hoje" tone="gold" icon="flash" />
            ) : null}
          </View>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              toggleFavoriteChef(chef.id);
            }}
            accessibilityLabel={isFav ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
            style={styles.favBtn}
            hitSlop={8}
          >
            <Ionicons
              name={isFav ? 'heart' : 'heart-outline'}
              size={18}
              color={isFav ? '#E05A5A' : '#FFFFFF'}
            />
          </Pressable>
        </View>

        <View style={styles.avatarRing}>
          <SmartImage uri={chef.avatar} style={styles.avatar} />
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={[styles.name, { color: palette.text }]} numberOfLines={1}>
            {chef.name}
          </Text>
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={14} color={palette.champagne} />
            <Text style={[styles.ratingText, { color: palette.text }]}>
              {chef.rating.toFixed(2)}
            </Text>
            <Text style={[styles.reviewCount, { color: palette.textMuted }]}>
              ({chef.reviewCount})
            </Text>
          </View>
        </View>

        <Text style={[styles.subtitle, { color: palette.textSecondary }]} numberOfLines={1}>
          {chef.title}
        </Text>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="location-outline" size={13} color={palette.textMuted} />
            <Text style={[styles.metaText, { color: palette.textMuted }]} numberOfLines={1}>
              {chef.neighborhood}, {chef.city} · {chef.distanceKm} km
            </Text>
          </View>
        </View>

        {!compact ? (
          <View style={styles.tagsRow}>
            {chef.specialties.slice(0, 3).map((tag) => (
              <View
                key={tag}
                style={[styles.tagPill, { backgroundColor: palette.surfaceMuted }]}
              >
                <Text style={[styles.tagText, { color: palette.textSecondary }]}>{tag}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={[styles.footer, { borderTopColor: palette.border }]}>
          <View>
            <Text style={[styles.priceLabel, { color: palette.textMuted }]}>A partir de</Text>
            <View style={styles.priceLine}>
              <Text style={[styles.priceValue, { color: palette.text }]}>
                {formatBRL(chef.startingPrice)}
              </Text>
              <Text style={[styles.priceUnit, { color: palette.textMuted }]}>/pessoa</Text>
            </View>
          </View>

          {showCompare ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                toggleCompareChef(chef.id);
              }}
              style={[
                styles.compareBtn,
                {
                  backgroundColor: isCompared ? palette.champagne : palette.surfaceMuted,
                },
              ]}
            >
              <Ionicons
                name={isCompared ? 'checkmark-circle' : 'git-compare-outline'}
                size={14}
                color={isCompared ? palette.textOnGold : palette.textSecondary}
              />
              <Text
                style={[
                  styles.compareText,
                  { color: isCompared ? palette.textOnGold : palette.textSecondary },
                ]}
              >
                {isCompared ? 'Comparando' : 'Comparar'}
              </Text>
            </Pressable>
          ) : (
            <View style={[styles.ctaPill, { backgroundColor: palette.forest }]}>
              <Text style={[styles.ctaText, { color: palette.textOnForest }]}>Ver chef</Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.lg,
    overflow: 'hidden',
  },
  coverWrap: {
    width: '100%',
    position: 'relative',
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  topRow: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  badgeStack: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
    paddingRight: 8,
  },
  favBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(15,46,36,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarRing: {
    position: 'absolute',
    bottom: -22,
    left: 14,
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2.5,
    borderColor: '#C9A66B',
    overflow: 'hidden',
    backgroundColor: '#0F2E24',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  body: {
    paddingHorizontal: 14,
    paddingTop: 28,
    paddingBottom: 14,
    gap: 6,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  name: {
    fontFamily: Fonts.displayBold,
    fontSize: 17,
    flex: 1,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontFamily: Fonts.sansBold,
    fontSize: 13,
  },
  reviewCount: {
    fontFamily: Fonts.sans,
    fontSize: 12,
  },
  subtitle: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  metaText: {
    fontFamily: Fonts.sans,
    fontSize: 12,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  tagPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  tagText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 11,
  },
  footer: {
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceLabel: {
    fontFamily: Fonts.sans,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  priceLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  priceValue: {
    fontFamily: Fonts.sansBold,
    fontSize: 16,
  },
  priceUnit: {
    fontFamily: Fonts.sans,
    fontSize: 12,
  },
  ctaPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.pill,
  },
  ctaText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
  },
  compareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radii.pill,
  },
  compareText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
  },
});
