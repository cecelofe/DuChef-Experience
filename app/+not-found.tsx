import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BrandLogo } from '@/src/components/ui/BrandLogo';
import { DuButton } from '@/src/components/ui/Primitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts } from '@/src/theme/tokens';

export default function NotFoundScreen() {
  const router = useRouter();
  const { palette } = useDuChef();

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <BrandLogo size="md" light={palette.mode === 'dark'} />
      <Text style={[styles.title, { color: palette.text }]}>Página não encontrada</Text>
      <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
        O endereço acessado não existe nesta demonstração do DuChef.
      </Text>
      <DuButton
        label="Voltar ao início"
        icon="home-outline"
        onPress={() => router.replace('/')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  title: {
    fontFamily: Fonts.displayBold,
    fontSize: 24,
    marginTop: 8,
  },
  subtitle: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    textAlign: 'center',
    maxWidth: 320,
    marginBottom: 8,
  },
});
