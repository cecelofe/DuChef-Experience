import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandMark } from '@/src/components/ui/BrandMark';
import { Button, Divider } from '@/src/components/ui/CleanPrimitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, Radii } from '@/src/theme/tokens';

export default function CleanEntryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { palette, themeMode, toggleTheme, setRole, resetDemoData } = useDuChef();

  const [showSplash, setShowSplash] = useState(true);
  const [splashOpacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const timer = setTimeout(() => {
      Animated.timing(splashOpacity, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }).start(() => setShowSplash(false));
    }, 550);
    return () => clearTimeout(timer);
  }, [splashOpacity]);

  const enterAs = (target: 'client' | 'pro' | 'admin') => {
    setRole(target);
    if (target === 'client') router.push('/client');
    else if (target === 'pro') router.push('/pro');
    else router.push('/admin');
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: Math.max(insets.top + 18, 28),
            paddingBottom: Math.max(insets.bottom + 28, 36),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {/* Top bar */}
          <View style={styles.topBar}>
            <BrandMark size="md" showTagline />
            <Pressable
              onPress={toggleTheme}
              accessibilityLabel="Alternar modo claro e escuro"
              style={[
                styles.themeBtn,
                { backgroundColor: palette.surfaceSecondary, borderColor: palette.border },
              ]}
            >
              <Ionicons
                name={themeMode === 'dark' ? 'sunny-outline' : 'moon-outline'}
                size={19}
                color={palette.text}
              />
            </Pressable>
          </View>

          {/* Clean Value Prop */}
          <View style={styles.hero}>
            <Text style={[styles.kicker, { color: palette.primary }]}>
              AMBIENTE DEMONSTRATIVO
            </Text>
            <Text style={[styles.headline, { color: palette.text }]}>
              Contrate um chef particular com a simplicidade que você merece.
            </Text>
            <Text style={[styles.lead, { color: palette.textSecondary }]}>
              Escolha qual perfil deseja explorar agora. Nenhuma conta real ou cobrança será feita.
            </Text>
          </View>

          {/* 3 Direct Role Choices — Clean list without visual clutter */}
          <View style={styles.rolesList}>
            <Pressable
              onPress={() => enterAs('client')}
              accessibilityRole="button"
              accessibilityLabel="Entrar como Cliente"
              style={({ pressed }) => [
                styles.roleRow,
                {
                  backgroundColor: palette.primarySoft,
                  borderColor: palette.primary,
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              <View style={[styles.roleIcon, { backgroundColor: palette.primary }]}>
                <Ionicons name="restaurant-outline" size={22} color={palette.primaryText} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.roleTitle, { color: palette.text }]}>Entrar como Cliente</Text>
                <Text style={[styles.roleDesc, { color: palette.textSecondary }]}>
                  Buscar chefs, comparar preços, encontrar seu chef ideal e contratar em 4 etapas.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={palette.primary} />
            </Pressable>

            <Pressable
              onPress={() => enterAs('pro')}
              accessibilityRole="button"
              accessibilityLabel="Entrar como Chef (DuChef Pro)"
              style={({ pressed }) => [
                styles.roleRow,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              <View style={[styles.roleIcon, { backgroundColor: palette.surfaceSecondary }]}>
                <Ionicons name="briefcase-outline" size={22} color={palette.text} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.roleTitle, { color: palette.text }]}>
                  Entrar como Chef (DuChef Pro)
                </Text>
                <Text style={[styles.roleDesc, { color: palette.textSecondary }]}>
                  Agenda do dia, solicitações, cardápios, lista de compras e ganhos do mês.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={palette.textMuted} />
            </Pressable>

            <Pressable
              onPress={() => enterAs('admin')}
              accessibilityRole="button"
              accessibilityLabel="Entrar como Administrador"
              style={({ pressed }) => [
                styles.roleRow,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              <View style={[styles.roleIcon, { backgroundColor: palette.surfaceSecondary }]}>
                <Ionicons name="layers-outline" size={22} color={palette.text} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.roleTitle, { color: palette.text }]}>
                  Entrar como Administrador
                </Text>
                <Text style={[styles.roleDesc, { color: palette.textSecondary }]}>
                  Painel SaaS com gestão de clientes, profissionais, financeiro, cupons e suporte.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={palette.textMuted} />
            </Pressable>
          </View>

          <Divider />

          <View style={styles.footer}>
            <Text style={[styles.footerNote, { color: palette.textMuted }]}>
              Base demonstrativa com 150 chefs, 540 pratos, 80 experiências e persistência local.
            </Text>
            <Button
              label="Personalizar perfil e preferências (Demo)"
              variant="ghost"
              size="sm"
              icon="options-outline"
              onPress={() => router.push('/onboarding')}
            />
            <Button
              label="Restaurar dados da demonstração"
              variant="outline"
              size="sm"
              icon="refresh-outline"
              onPress={() => resetDemoData()}
            />
          </View>
        </View>
      </ScrollView>

      {showSplash ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.splash, { backgroundColor: palette.background, opacity: splashOpacity }]}
        >
          <BrandMark size="lg" showTagline />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 20, alignItems: 'center' },
  container: { width: '100%', maxWidth: 600, gap: 28 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  themeBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: { gap: 10 },
  kicker: { fontFamily: Fonts.bold, fontSize: 12.5, letterSpacing: 1 },
  headline: { fontFamily: Fonts.bold, fontSize: 28, lineHeight: 35, letterSpacing: -0.5 },
  lead: { fontFamily: Fonts.regular, fontSize: 16, lineHeight: 24 },
  rolesList: { gap: 12 },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
  },
  roleIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleTitle: { fontFamily: Fonts.bold, fontSize: 16.5 },
  roleDesc: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 20, marginTop: 3 },
  footer: { gap: 12, alignItems: 'flex-start' },
  footerNote: { fontFamily: Fonts.regular, fontSize: 13.5, lineHeight: 20 },
  splash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
