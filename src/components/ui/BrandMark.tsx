import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts } from '@/src/theme/tokens';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  symbolOnly?: boolean;
}

export function BrandMark({
  size = 'md',
  showTagline = false,
  symbolOnly = false,
}: BrandMarkProps) {
  const { palette } = useDuChef();
  const boxSize = size === 'lg' ? 52 : size === 'sm' ? 30 : 38;
  const wordSize = size === 'lg' ? 30 : size === 'sm' ? 18 : 22;

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.symbolBox,
          {
            width: boxSize,
            height: boxSize,
            borderRadius: Math.round(boxSize * 0.25),
            backgroundColor: palette.primary,
          },
        ]}
      >
        <Svg width={boxSize * 0.68} height={boxSize * 0.68} viewBox="0 0 64 64" fill="none">
          <Path
            d="M32 14C33.8 14 35.2 15.4 35.2 17.2C35.2 17.8 35 18.4 34.7 18.9C44 20.1 51.2 28.1 51.2 37.8V39.8H12.8V37.8C12.8 28.1 20 20.1 29.3 18.9C29 18.4 28.8 17.8 28.8 17.2C28.8 15.4 30.2 14 32 14Z"
            fill={palette.primaryText}
          />
          <Path
            d="M19 35C20 28.5 25.5 23.5 32 23.5"
            stroke={palette.primary}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
          <Rect x="10" y="43.5" width="44" height="4.2" rx="2.1" fill={palette.primaryText} />
        </Svg>
      </View>

      {!symbolOnly ? (
        <View>
          <Text style={[styles.wordmark, { fontSize: wordSize, color: palette.text }]}>
            DuChef
          </Text>
          {showTagline ? (
            <Text style={[styles.tagline, { color: palette.textSecondary }]}>
              Seu chef, do seu jeito.
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  symbolBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    fontFamily: Fonts.bold,
    letterSpacing: -0.6,
  },
  tagline: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    marginTop: 1,
  },
});
