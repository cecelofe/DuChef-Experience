import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CleanImage } from '@/src/components/ui/CleanPrimitives';
import { FOOD_PHOTOS } from '@/src/data/photos';
import { useDuChef } from '@/src/store/DuChefContext';
import { usePremiumLayout, usePremiumTheme } from '../components';
import { PremiumRadius, PremiumShadow, PremiumType } from '../tokens';

const ROLES = [
  {
    id: 'client' as const,
    title: 'Entrar como Cliente',
    description: 'Encontre um chef, escolha o menu e viva uma noite inesquecível.',
    icon: 'sparkles-outline' as const,
    route: '/client',
  },
  {
    id: 'pro' as const,
    title: 'Entrar como Chef',
    description: 'Sua operação gastronômica, agenda e ganhos em um só lugar.',
    icon: 'restaurant-outline' as const,
    route: '/pro',
  },
  {
    id: 'admin' as const,
    title: 'Entrar como Administrador',
    description: 'Marketplace, operações, financeiro e dados em um painel premium.',
    icon: 'grid-outline' as const,
    route: '/admin',
  },
];

export function PremiumEntryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDesktop } = usePremiumLayout();
  const theme = usePremiumTheme();
  const { themeMode, toggleTheme, setRole } = useDuChef();

  const enterAs = (role: 'client' | 'pro' | 'admin', route: string) => {
    setRole(role);
    router.push(route as never);
  };

  const brand = (
    <View style={styles.brandRow}>
      <View style={[styles.brandMark, { backgroundColor: theme.primary }]}>
        <Ionicons name="restaurant" size={21} color={theme.primaryText} />
      </View>
      <View>
        <Text style={[styles.brand, { color: '#FFFDF8' }]}>DuChef</Text>
        <Text style={[styles.brandTag, { color: 'rgba(255,253,248,0.72)' }]}>
          Seu chef, do seu jeito.
        </Text>
      </View>
    </View>
  );

  const themeButton = (
    <Pressable
      onPress={toggleTheme}
      accessibilityLabel="Alternar modo claro e escuro"
      style={[
        styles.themeButton,
        {
          backgroundColor: isDesktop ? theme.surfaceElevated : 'rgba(255,255,255,0.16)',
          borderColor: isDesktop ? theme.border : 'rgba(255,255,255,0.24)',
        },
      ]}
    >
      <Ionicons
        name={themeMode === 'dark' ? 'sunny-outline' : 'moon-outline'}
        size={18}
        color={isDesktop ? theme.text : '#FFFDF8'}
      />
    </Pressable>
  );

  const roleCards = (
      <View style={styles.roleList}>
        {ROLES.map((role) => (
          <Pressable
            key={role.id}
            onPress={() => enterAs(role.id, role.route)}
            accessibilityRole="button"
            accessibilityLabel={role.title}
            style={({ pressed }) => [
              styles.roleRow,
              {
                backgroundColor: role.id === 'client' ? theme.primary : theme.surfaceElevated,
                borderColor: role.id === 'client' ? theme.primary : theme.border,
                opacity: pressed ? 0.9 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.roleIcon,
                {
                  backgroundColor:
                    role.id === 'client' ? 'rgba(255,253,248,0.16)' : theme.primarySoft,
                },
              ]}
            >
              <Ionicons
                name={role.icon}
                size={21}
                color={role.id === 'client' ? theme.primaryText : theme.primary}
              />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text
                style={[
                  styles.roleTitle,
                  { color: role.id === 'client' ? theme.primaryText : theme.text },
                ]}
              >
                {role.title}
              </Text>
              <Text
                style={[
                  styles.roleDescription,
                  {
                    color:
                      role.id === 'client'
                        ? 'rgba(255,253,248,0.76)'
                        : theme.textSecondary,
                  },
                ]}
              >
                {role.description}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={role.id === 'client' ? theme.primaryText : theme.textMuted}
            />
          </Pressable>
        ))}
      </View>
  );

  const utilityLinks = (
    <View style={styles.utilityLinks}>
      <Pressable onPress={() => router.push('/courier')} accessibilityRole="button" accessibilityLabel="Entrar como entregador" style={styles.utilityLink}>
        <Ionicons name="bicycle-outline" size={15} color={theme.textSecondary} />
        <Text style={[styles.utilityText, { color: theme.textSecondary }]}>Entregador</Text>
      </Pressable>
      <View style={[styles.utilityDot, { backgroundColor: theme.border }]} />
      <Pressable onPress={() => router.push('/demo-center')} accessibilityRole="button" accessibilityLabel="Abrir Central de Demonstração" style={styles.utilityLink}>
        <Ionicons name="flask-outline" size={15} color={theme.textSecondary} />
        <Text style={[styles.utilityText, { color: theme.textSecondary }]}>Central de Demonstração</Text>
      </Pressable>
    </View>
  );

  const roles = (
    <View style={[styles.roles, { maxWidth: isDesktop ? 500 : undefined }]}>
      <Text style={[styles.kicker, { color: theme.gold }]}>UMA EXPERIÊNCIA DUCHEF</Text>
      <Text style={[styles.headline, { color: theme.text }]}>
        Uma noite especial começa com a pessoa certa.
      </Text>
      <Text style={[styles.lead, { color: theme.textSecondary }]}>
        Chefs, menus e experiências selecionadas para transformar qualquer ocasião.
      </Text>
      {roleCards}
      <Text style={[styles.demoNote, { color: theme.textMuted }]}>
        Ambiente demonstrativo · sem pagamentos reais · dados sintéticos
      </Text>
      {utilityLinks}
    </View>
  );

  if (isDesktop) {
    return (
      <View style={[styles.desktopRoot, { backgroundColor: theme.background }]}>
        <View style={styles.desktopImagePane}>
          <CleanImage uri={FOOD_PHOTOS.frenchFineDining} style={StyleSheet.absoluteFill} label="Mesa DuChef" />
          <LinearGradient
            colors={['rgba(6,15,10,0.06)', 'rgba(6,15,10,0.48)', 'rgba(6,15,10,0.86)']}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.desktopBrand}>{brand}</View>
          <View style={styles.desktopQuote}>
            <Text style={styles.desktopQuoteKicker}>GASTRONOMIA AUTORAL</Text>
            <Text style={styles.desktopQuoteTitle}>
              Grandes encontros{'\n'}acontecem à mesa.
            </Text>
            <Text style={styles.desktopQuoteBody}>
              Do jantar a dois ao evento da empresa. Um chef, um menu, uma experiência só sua.
            </Text>
          </View>
        </View>
        <View style={[styles.desktopPanel, { paddingTop: Math.max(insets.top + 20, 40) }]}>
          <View style={styles.desktopPanelTop}>{themeButton}</View>
          {roles}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.mobileRoot, { backgroundColor: theme.background }]}>
      <View style={styles.mobileHero}>
        <CleanImage uri={FOOD_PHOTOS.frenchFineDining} style={StyleSheet.absoluteFill} label="Mesa DuChef" />
        <LinearGradient
          colors={['rgba(6,15,10,0.22)', 'rgba(6,15,10,0.48)', 'rgba(6,15,10,0.86)']}
          locations={[0, 0.52, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.mobileHeroTop, { paddingTop: Math.max(insets.top + 10, 20) }]}>
          {brand}
          {themeButton}
        </View>
        <View style={styles.mobileHeroCopy}>
          <Text style={styles.mobileHeroKicker}>GASTRONOMIA AUTORAL</Text>
          <Text style={styles.mobileHeroTitle}>Grandes encontros{'\n'}acontecem à mesa.</Text>
        </View>
      </View>
      <View style={[styles.mobileRoles, { paddingBottom: Math.max(insets.bottom + 22, 30) }]}>
        <Text style={[styles.lead, { color: theme.textSecondary }]}>
          Escolha como deseja entrar. Sem cadastro, sem cobrança real.
        </Text>
        {roleCards}
        {utilityLinks}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  desktopRoot: { flex: 1, flexDirection: 'row' },
  desktopImagePane: { flex: 1.1, minHeight: 720, position: 'relative', overflow: 'hidden' },
  desktopBrand: { position: 'absolute', top: 42, left: 48 },
  desktopQuote: { position: 'absolute', left: 48, right: 48, bottom: 54, gap: 10 },
  desktopQuoteKicker: { ...PremiumType.kicker, color: 'rgba(255,253,248,0.72)' },
  desktopQuoteTitle: { ...PremiumType.display, fontSize: 46, lineHeight: 51, color: '#FFFDF8' },
  desktopQuoteBody: { ...PremiumType.body, color: 'rgba(255,253,248,0.78)', maxWidth: 440 },
  desktopPanel: { flex: 0.9, paddingHorizontal: 64, paddingBottom: 48, justifyContent: 'center' },
  desktopPanelTop: { position: 'absolute', top: 36, right: 48 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandMark: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  brand: { ...PremiumType.h2, fontSize: 23 },
  brandTag: { ...PremiumType.caption, marginTop: 1 },
  themeButton: { width: 44, height: 44, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  roles: { width: '100%', gap: 16 },
  kicker: { ...PremiumType.kicker },
  headline: { ...PremiumType.h1, fontSize: 31, lineHeight: 37 },
  lead: { ...PremiumType.body, maxWidth: 430 },
  roleList: { gap: 10, marginTop: 6 },
  roleRow: {
    minHeight: 78,
    borderRadius: PremiumRadius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...PremiumShadow.card,
  },
  roleIcon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  roleTitle: { ...PremiumType.h3, fontSize: 16.5 },
  roleDescription: { ...PremiumType.caption, lineHeight: 16 },
  demoNote: { ...PremiumType.caption, marginTop: 4 },
  utilityLinks: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 8 },
  utilityLink: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 32 },
  utilityText: { ...PremiumType.caption, fontWeight: '600' },
  utilityDot: { width: 3, height: 3, borderRadius: 2 },
  mobileRoot: { flex: 1 },
  mobileHero: { height: 390, position: 'relative', overflow: 'hidden' },
  mobileHeroTop: { position: 'absolute', top: 0, left: 20, right: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mobileHeroCopy: { position: 'absolute', left: 20, right: 20, bottom: 34, gap: 7 },
  mobileHeroKicker: { ...PremiumType.kicker, color: 'rgba(255,253,248,0.76)' },
  mobileHeroTitle: { ...PremiumType.display, fontSize: 36, lineHeight: 41, color: '#FFFDF8' },
  mobileRoles: { paddingHorizontal: 20, paddingTop: 6 },
});
