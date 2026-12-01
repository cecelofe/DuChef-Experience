import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandLogo } from '@/src/components/ui/BrandLogo';
import { DuBadge, DuButton, SmartImage } from '@/src/components/ui/Primitives';
import { FOOD_PHOTOS } from '@/src/data/photos';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, Radii, Shadows } from '@/src/theme/tokens';

export default function DemoHubScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 860;

  const {
    palette,
    themeMode,
    toggleTheme,
    setRole,
    resetDemoData,
    chefs,
    dishes,
    experiences,
    bookings,
  } = useDuChef();

  const [showSplash, setShowSplash] = useState(true);
  const [splashOpacity] = useState(() => new Animated.Value(1));
  const [splashScale] = useState(() => new Animated.Value(0.92));
  const [contentFade] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.parallel([
      Animated.spring(splashScale, {
        toValue: 1,
        tension: 40,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(splashOpacity, {
          toValue: 0,
          duration: 420,
          useNativeDriver: true,
        }),
        Animated.timing(contentFade, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start(() => setShowSplash(false));
    }, 950);

    return () => clearTimeout(timer);
  }, [splashOpacity, splashScale, contentFade]);

  const enterClient = () => {
    setRole('client');
    router.push('/(client)');
  };

  const enterOnboarding = () => {
    setRole('client');
    router.push('/onboarding');
  };

  const enterPro = () => {
    setRole('pro');
    router.push('/(pro)');
  };

  const enterAdmin = () => {
    setRole('admin');
    router.push('/admin');
  };

  const approvedChefsCount = chefs.filter((c) => c.approvalStatus === 'approved').length;

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top + 16, 24),
            paddingBottom: Math.max(insets.bottom + 28, 36),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[styles.wrapper, { opacity: showSplash ? 0.15 : contentFade }]}>
          {/* Top Bar */}
          <View style={styles.topBar}>
            <BrandLogo size="md" light={themeMode === 'dark'} showTagline />
            <View style={styles.topActions}>
              <Pressable
                onPress={toggleTheme}
                accessibilityLabel="Alternar tema claro e escuro"
                style={[
                  styles.iconCircle,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Ionicons
                  name={themeMode === 'dark' ? 'sunny-outline' : 'moon-outline'}
                  size={18}
                  color={palette.text}
                />
              </Pressable>
            </View>
          </View>

          {/* Editorial Hero Card */}
          <View style={[styles.heroCard, Shadows.elevated]}>
            <SmartImage uri={FOOD_PHOTOS.frenchFineDining} style={styles.heroImage} />
            <LinearGradient
              colors={['rgba(9,30,23,0.45)', 'rgba(9,30,23,0.88)', '#091E17']}
              style={styles.heroOverlay}
            >
              <DuBadge label="MODO DEMONSTRAÇÃO 360°" tone="gold" icon="sparkles" />
              <Text style={styles.heroTitle}>
                A alta gastronomia particular, a um toque de distância.
              </Text>
              <Text style={styles.heroDesc}>
                Explore o ecossistema completo do DuChef sem criar conta real: experiência do
                cliente, contratação em 15 etapas, DuChef AI, área do chef e painel administrativo.
              </Text>

              <View style={styles.statsStrip}>
                <View style={styles.statBox}>
                  <Text style={styles.statVal}>{approvedChefsCount}+</Text>
                  <Text style={styles.statLbl}>Chefs curados</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                  <Text style={styles.statVal}>{dishes.length}</Text>
                  <Text style={styles.statLbl}>Pratos autorais</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                  <Text style={styles.statVal}>{experiences.length}</Text>
                  <Text style={styles.statLbl}>Experiências</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                  <Text style={styles.statVal}>{bookings.length}</Text>
                  <Text style={styles.statLbl}>Reservas demo</Text>
                </View>
              </View>
            </LinearGradient>
          </View>

          {/* Section Title */}
          <View style={styles.sectionIntro}>
            <Text style={[styles.sectionTitle, { color: palette.text }]}>
              Escolha sua experiência
            </Text>
            <Text style={[styles.sectionSub, { color: palette.textSecondary }]}>
              Alterne entre os perfis a qualquer momento. Todas as ações ficam salvas localmente.
            </Text>
          </View>

          {/* 3 Experience Cards */}
          <View style={[styles.cardsGrid, isWide && styles.cardsGridWide]}>
            {/* Client Card */}
            <Pressable
              onPress={enterClient}
              accessibilityRole="button"
              accessibilityLabel="Entrar como cliente"
              style={({ pressed }) => [
                styles.roleCard,
                isWide && styles.roleCardWide,
                {
                  backgroundColor: palette.card,
                  borderColor: palette.border,
                  opacity: pressed ? 0.94 : 1,
                },
                Shadows.card,
              ]}
            >
              <View style={[styles.roleIconWrap, { backgroundColor: '#0F2E24' }]}>
                <Ionicons name="wine-outline" size={24} color="#C9A66B" />
              </View>
              <DuBadge label="App do Cliente" tone="gold" />
              <Text style={[styles.roleTitle, { color: palette.text }]}>Entrar como Cliente</Text>
              <Text style={[styles.roleDesc, { color: palette.textSecondary }]}>
                Descubra 20+ chefs, compare perfis, explore o mapa, converse com a DuChef AI e
                percorra a contratação completa em 15 etapas.
              </Text>
              <View style={styles.roleActions}>
                <DuButton
                  label="Acessar App Cliente"
                  iconRight="arrow-forward"
                  onPress={enterClient}
                  fullWidth
                />
                <DuButton
                  label="Fazer Onboarding completo"
                  variant="outline"
                  size="sm"
                  icon="compass-outline"
                  onPress={enterOnboarding}
                  fullWidth
                />
              </View>
            </Pressable>

            {/* Chef Pro Card */}
            <Pressable
              onPress={enterPro}
              accessibilityRole="button"
              accessibilityLabel="Entrar como chef"
              style={({ pressed }) => [
                styles.roleCard,
                isWide && styles.roleCardWide,
                {
                  backgroundColor: palette.card,
                  borderColor: palette.border,
                  opacity: pressed ? 0.94 : 1,
                },
                Shadows.card,
              ]}
            >
              <View style={[styles.roleIconWrap, { backgroundColor: '#C9A66B' }]}>
                <Ionicons name="flame-outline" size={24} color="#0F2E24" />
              </View>
              <DuBadge label="DuChef Pro" tone="forest" />
              <Text style={[styles.roleTitle, { color: palette.text }]}>Entrar como Chef</Text>
              <Text style={[styles.roleDesc, { color: palette.textSecondary }]}>
                Dashboard financeiro, agenda, gestão de propostas, criação de cardápios, lista de
                compras, carteira digital simulada e Assistente Chef AI.
              </Text>
              <View style={styles.roleActions}>
                <DuButton
                  label="Abrir DuChef Pro"
                  variant="gold"
                  iconRight="arrow-forward"
                  onPress={enterPro}
                  fullWidth
                />
              </View>
            </Pressable>

            {/* Admin Card */}
            <Pressable
              onPress={enterAdmin}
              accessibilityRole="button"
              accessibilityLabel="Entrar como administrador"
              style={({ pressed }) => [
                styles.roleCard,
                isWide && styles.roleCardWide,
                {
                  backgroundColor: palette.card,
                  borderColor: palette.border,
                  opacity: pressed ? 0.94 : 1,
                },
                Shadows.card,
              ]}
            >
              <View style={[styles.roleIconWrap, { backgroundColor: palette.surfaceMuted }]}>
                <Ionicons name="grid-outline" size={24} color={palette.forest} />
              </View>
              <DuBadge label="Painel Web & Mobile" tone="muted" />
              <Text style={[styles.roleTitle, { color: palette.text }]}>
                Entrar como Administrador
              </Text>
              <Text style={[styles.roleDesc, { color: palette.textSecondary }]}>
                Aprovação de chefs, gestão de clientes, financeiro, comissões, criação de cupons
                ativos, categorias, avaliações, denúncias e disputas.
              </Text>
              <View style={styles.roleActions}>
                <DuButton
                  label="Abrir Painel Admin"
                  variant="outline"
                  iconRight="arrow-forward"
                  onPress={enterAdmin}
                  fullWidth
                />
              </View>
            </Pressable>
          </View>

          {/* Footer Demo Utilities */}
          <View
            style={[
              styles.footerBar,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.footerTitle, { color: palette.text }]}>
                Dados 100% demonstrativos e persistidos no dispositivo
              </Text>
              <Text style={[styles.footerSub, { color: palette.textMuted }]}>
                Nenhuma cobrança real, API paga ou envio externo ocorre nesta versão.
              </Text>
            </View>
            <DuButton
              label="Restaurar demonstração"
              variant="outline"
              size="sm"
              icon="refresh-outline"
              onPress={() => {
                resetDemoData();
              }}
            />
          </View>
        </Animated.View>
      </ScrollView>

      {/* Animated Splash Overlay */}
      {showSplash ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.splashOverlay, { opacity: splashOpacity }]}
        >
          <LinearGradient colors={['#091E17', '#0F2E24', '#163D30']} style={styles.splashInner}>
            <Animated.View style={{ transform: [{ scale: splashScale }], alignItems: 'center' }}>
              <BrandLogo size="lg" light showTagline />
              <View style={styles.splashLine} />
              <Text style={styles.splashSub}>EXPERIENCE 360 · CONCIERGE GASTRONÔMICO</Text>
            </Animated.View>
          </LinearGradient>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  wrapper: {
    width: '100%',
    maxWidth: 1080,
    gap: 22,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    borderRadius: Radii.xl,
    overflow: 'hidden',
    minHeight: 280,
    backgroundColor: '#091E17',
  },
  heroImage: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    padding: 24,
    paddingTop: 28,
    gap: 12,
    justifyContent: 'flex-end',
    minHeight: 280,
  },
  heroTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 28,
    lineHeight: 35,
    color: '#FAF8F4',
    maxWidth: 620,
  },
  heroDesc: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 21,
    color: 'rgba(250,248,244,0.84)',
    maxWidth: 640,
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(201,166,107,0.28)',
    flexWrap: 'wrap',
    gap: 10,
  },
  statBox: {
    alignItems: 'flex-start',
  },
  statVal: {
    fontFamily: Fonts.displayBold,
    fontSize: 20,
    color: '#C9A66B',
  },
  statLbl: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: 'rgba(250,248,244,0.75)',
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(250,248,244,0.16)',
  },
  sectionIntro: {
    gap: 4,
  },
  sectionTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 24,
  },
  sectionSub: {
    fontFamily: Fonts.sans,
    fontSize: 14,
  },
  cardsGrid: {
    gap: 16,
  },
  cardsGridWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  roleCard: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 20,
    gap: 11,
  },
  roleCardWide: {
    flex: 1,
    justifyContent: 'space-between',
  },
  roleIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 21,
  },
  roleDesc: {
    fontFamily: Fonts.sans,
    fontSize: 13.5,
    lineHeight: 20,
  },
  roleActions: {
    marginTop: 6,
    gap: 8,
  },
  footerBar: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
  },
  footerTitle: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13.5,
  },
  footerSub: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    marginTop: 2,
  },
  splashOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    zIndex: 100,
  },
  splashInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  splashLine: {
    width: 56,
    height: 2,
    backgroundColor: '#C9A66B',
    marginTop: 22,
    marginBottom: 14,
    borderRadius: 2,
  },
  splashSub: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 2.2,
    color: 'rgba(250,248,244,0.75)',
  },
});
