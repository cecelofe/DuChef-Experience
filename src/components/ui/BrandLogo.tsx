import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Fonts } from '@/src/theme/tokens';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  light?: boolean;
  showTagline?: boolean;
}

export function BrandLogo({ size = 'md', light = false, showTagline = false }: BrandLogoProps) {
  const iconDim = size === 'lg' ? 54 : size === 'sm' ? 28 : 38;
  const fontSize = size === 'lg' ? 34 : size === 'sm' ? 19 : 24;
  const primaryColor = light ? '#FAF8F4' : '#0F2E24';
  const goldColor = '#C9A66B';

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View
          style={[
            styles.crest,
            {
              width: iconDim,
              height: iconDim,
              borderRadius: iconDim / 2,
              backgroundColor: light ? 'rgba(201,166,107,0.16)' : '#0F2E24',
              borderColor: goldColor,
            },
          ]}
        >
          <Svg width={iconDim * 0.62} height={iconDim * 0.62} viewBox="0 0 36 36" fill="none">
            {/* Cloche dome */}
            <Path
              d="M6 24C6 16.5 11.4 11 18 11C24.6 11 30 16.5 30 24"
              stroke={goldColor}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            {/* Cloche base tray */}
            <Path
              d="M4 25.5H32"
              stroke={goldColor}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            {/* Cloche top knob */}
            <Circle cx={18} cy={8} r={2.2} fill={goldColor} />
            {/* Culinary spark */}
            <Path
              d="M18 15.5V20.5M15.5 18H20.5"
              stroke={goldColor}
              strokeWidth={1.6}
              strokeLinecap="round"
            />
          </Svg>
        </View>
        <View>
          <View style={styles.wordmarkRow}>
            <Text style={[styles.wordmark, { fontSize, color: primaryColor }]}>Du</Text>
            <Text style={[styles.wordmarkGold, { fontSize, color: goldColor }]}>Chef</Text>
          </View>
          {showTagline ? (
            <Text
              style={[
                styles.tagline,
                { color: light ? 'rgba(250,248,244,0.78)' : '#6C7772' },
              ]}
            >
              Seu chef. Sua experiência.
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-start',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  crest: {
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  wordmark: {
    fontFamily: Fonts.displayBold,
    letterSpacing: -0.4,
  },
  wordmarkGold: {
    fontFamily: Fonts.displayBold,
    letterSpacing: -0.4,
  },
  tagline: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    letterSpacing: 0.4,
    marginTop: 1,
  },
});
