import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BrandMark } from '@/src/components/ui/BrandMark';
import { Button } from '@/src/components/ui/CleanPrimitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts } from '@/src/theme/tokens';

export default function NotFoundScreen() {
  const router = useRouter();
  const { palette } = useDuChef();

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <BrandMark size="md" />
      <Text style={[styles.title, { color: palette.text }]}>Página não encontrada</Text>
      <Text style={[styles.sub, { color: palette.textSecondary }]}>
        Volte para a tela inicial do DuChef para continuar navegando.
      </Text>
      <Button label="Ir para o início" icon="home-outline" onPress={() => router.replace('/')} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontFamily: Fonts.bold, fontSize: 22, marginTop: 8 },
  sub: { fontFamily: Fonts.regular, fontSize: 15, textAlign: 'center', maxWidth: 320, marginBottom: 8 },
});
