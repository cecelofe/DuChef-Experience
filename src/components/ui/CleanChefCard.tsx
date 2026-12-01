import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii } from '@/src/theme/tokens';
import { Chef } from '@/src/types/duchef';
import { CleanImage } from './CleanPrimitives';

interface CleanChefCardProps {
  chef: Chef;
  onPress: () => void;
  compact?: boolean;
  showCompare?: boolean;
}

/**
 * CleanChefCard (V2):
 * Strictly limited to 7 essential data points for instant scanning:
 * 1. Fotografia
 * 2. Nome
 * 3. Especialidade
 * 4. Avaliação
 * 5. Distância
 * 6. Preço inicial
 * 7. Favorito
 */
export function CleanChefCard({
  chef,
  onPress,
  compact = false,
  showCompare = false,
}: CleanChefCardProps) {
  const { palette, favoriteChefIds, toggleFavoriteChef, compareChefIds, toggleCompareChef } =
    useDuChef();
  const isFav = favoriteChefIds.includes(chef.id);
  const isCompared = compareChefIds.includes(chef.id);

  return (
    <View style={{ width: compact ? 256 : '100%', gap: 8 }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${chef.name}, ${chef.specialty}, a partir de ${formatBRL(chef.startingPrice)} por pessoa`}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: palette.surface,
            borderColor: isCompared ? palette.primary : palette.border,
            opacity: pressed ? 0.92 : 1,
          },
        ]}
      >
        {/* 1. Fotografia + 7. Favorito */}
        <View style={[styles.photoWrap, { height: compact ? 168 : 204 }]}>
          <CleanImage uri={chef.coverImage} style={styles.photo} label={chef.name} />
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              toggleFavoriteChef(chef.id);
            }}
            accessibilityRole="button"
            accessibilityLabel={isFav ? `Remover ${chef.name} dos favoritos` : `Favoritar ${chef.name}`}
            hitSlop={10}
            style={styles.heartBtn}
          >
            <Ionicons
              name={isFav ? 'heart' : 'heart-outline'}
              size={20}
              color={isFav ? '#EF4444' : '#FFFFFF'}
            />
          </Pressable>
        </View>

        {/* Body: Nome, Avaliação, Especialidade, Distância, Preço inicial */}
        <View style={styles.body}>
          <View style={styles.topLine}>
            <Text style={[styles.name, { color: palette.text }]} numberOfLines={1}>
              {chef.name}
            </Text>
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={14} color={palette.text} />
              <Text style={[styles.rating, { color: palette.text }]}>
                {chef.rating.toFixed(2)}
              </Text>
            </View>
          </View>

          <Text style={[styles.specialty, { color: palette.textSecondary }]} numberOfLines={1}>
            {chef.specialty}
          </Text>

          <View style={styles.bottomLine}>
            <Text style={[styles.distance, { color: palette.textMuted }]} numberOfLines={1}>
              {chef.distanceKm} km · {chef.neighborhood}
            </Text>
            <Text style={[styles.price, { color: palette.text }]} numberOfLines={1}>
              <Text style={[styles.priceUnit, { color: palette.textMuted }]}>A partir de </Text>
              {formatBRL(chef.startingPrice)}
              <Text style={[styles.priceUnit, { color: palette.textMuted }]}>/p</Text>
            </Text>
          </View>
        </View>
      </Pressable>

      {showCompare ? (
        <Pressable
          onPress={() => toggleCompareChef(chef.id)}
          style={[
            styles.compareLink,
            {
              backgroundColor: isCompared ? palette.primarySoft : palette.surfaceSecondary,
              borderColor: isCompared ? palette.primary : palette.border,
            },
          ]}
        >
          <Ionicons
            name={isCompared ? 'checkmark-circle' : 'git-compare-outline'}
            size={15}
            color={isCompared ? palette.primary : palette.textSecondary}
          />
          <Text
            style={[
              styles.compareText,
              { color: isCompared ? palette.primary : palette.textSecondary },
            ]}
          >
            {isCompared ? 'Selecionado para comparar' : 'Comparar profissional'}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  photoWrap: {
    width: '100%',
    position: 'relative',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  heartBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(17, 24, 22, 0.42)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 14,
    gap: 5,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  name: {
    fontFamily: Fonts.bold,
    fontSize: 16.5,
    flex: 1,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rating: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
  },
  specialty: {
    fontFamily: Fonts.regular,
    fontSize: 14,
  },
  bottomLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
  },
  distance: {
    fontFamily: Fonts.regular,
    fontSize: 13.5,
    flex: 1,
  },
  price: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    flexShrink: 0,
  },
  priceUnit: {
    fontFamily: Fonts.regular,
    fontSize: 13,
  },
  compareLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  compareText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
  },
});
