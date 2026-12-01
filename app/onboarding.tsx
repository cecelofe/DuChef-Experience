import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandLogo } from '@/src/components/ui/BrandLogo';
import { Chip, DuBadge, DuButton, DuCard, SmartImage } from '@/src/components/ui/Primitives';
import { FOOD_PHOTOS } from '@/src/data/photos';
import { DEMO_LOCATIONS } from '@/src/data/seed';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, Radii } from '@/src/theme/tokens';

const SLIDES = [
  {
    title: 'Chefs curados direto na sua cozinha',
    subtitle: 'Dos grandes nomes da gastronomia italiana aos mestres da parrilla — selecionados e verificados.',
    image: FOOD_PHOTOS.italianPasta,
    badge: 'Descoberta Curada',
  },
  {
    title: 'Contratação transparente em poucos toques',
    subtitle: 'Escolha cardápio, restrições alimentares, ingredientes e acompanhe cada etapa até o servir.',
    image: FOOD_PHOTOS.romanticDinner,
    badge: 'Experiência Sem Atrito',
  },
  {
    title: 'DuChef AI: seu concierge particular',
    subtitle: 'Diga o estilo do jantar, número de convidados e orçamento — nossa IA monta o plano perfeito.',
    image: FOOD_PHOTOS.sushiOmakase,
    badge: 'Inteligência Gastronômica',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { palette, userProfile, updateUserProfile, categories, setRole, showToast } = useDuChef();

  const [step, setStep] = useState<'slides' | 'auth' | 'role' | 'location' | 'preferences'>('slides');
  const [slideIdx, setSlideIdx] = useState(0);
  const [authTab, setAuthTab] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState(userProfile.name);
  const [email, setEmail] = useState(userProfile.email);
  const [password, setPassword] = useState('••••••••');
  const [selectedRole, setSelectedRole] = useState<'client' | 'pro'>('client');
  const [selectedLoc, setSelectedLoc] = useState(
    DEMO_LOCATIONS.find((l) => l.neighborhood === userProfile.neighborhood) ?? DEMO_LOCATIONS[0]
  );
  const [prefs, setPrefs] = useState<string[]>(userProfile.preferences);

  const togglePref = (catId: string) => {
    setPrefs((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const finishOnboarding = () => {
    updateUserProfile({
      name: name.trim() || 'Camila Duarte',
      email: email.trim() || 'camila.duarte@exemplo.com.br',
      city: selectedLoc.city,
      neighborhood: selectedLoc.neighborhood,
      address: selectedLoc.address,
      preferences: prefs.length > 0 ? prefs : ['chef-particular'],
      onboardingCompleted: true,
    });
    setRole(selectedRole);
    showToast('Bem-vindo ao DuChef!', 'Suas preferências gastronômicas foram salvas.');
    router.replace(selectedRole === 'pro' ? '/(pro)' : '/(client)');
  };

  const stepIndex = ['slides', 'auth', 'role', 'location', 'preferences'].indexOf(step);

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: Math.max(insets.top + 12, 20),
            paddingBottom: Math.max(insets.bottom + 24, 32),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Pressable
              onPress={() => {
                if (step === 'slides') router.back();
                else if (step === 'auth') setStep('slides');
                else if (step === 'role') setStep('auth');
                else if (step === 'location') setStep('role');
                else setStep('location');
              }}
              style={[styles.backBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
            >
              <Ionicons name="arrow-back" size={18} color={palette.text} />
            </Pressable>
            <BrandLogo size="sm" light={palette.mode === 'dark'} />
            <Pressable onPress={finishOnboarding}>
              <Text style={[styles.skipText, { color: palette.champagneDark }]}>Pular</Text>
            </Pressable>
          </View>

          {/* Progress Dots */}
          <View style={styles.progressRow}>
            {[0, 1, 2, 3, 4].map((idx) => (
              <View
                key={idx}
                style={[
                  styles.progressSegment,
                  {
                    backgroundColor: idx <= stepIndex ? palette.champagne : palette.border,
                  },
                ]}
              />
            ))}
          </View>

          {step === 'slides' ? (
            <View style={styles.sectionGap}>
              <View style={styles.slideCard}>
                <SmartImage uri={SLIDES[slideIdx].image} style={styles.slideImage} />
                <LinearGradient
                  colors={['transparent', 'rgba(9,30,23,0.75)', '#091E17']}
                  style={styles.slideGradient}
                >
                  <DuBadge label={SLIDES[slideIdx].badge} tone="gold" />
                  <Text style={styles.slideTitle}>{SLIDES[slideIdx].title}</Text>
                  <Text style={styles.slideSub}>{SLIDES[slideIdx].subtitle}</Text>
                </LinearGradient>
              </View>

              <View style={styles.slideDots}>
                {SLIDES.map((_, idx) => (
                  <Pressable
                    key={idx}
                    onPress={() => setSlideIdx(idx)}
                    style={[
                      styles.dot,
                      {
                        width: idx === slideIdx ? 28 : 8,
                        backgroundColor: idx === slideIdx ? palette.forest : palette.borderStrong,
                      },
                    ]}
                  />
                ))}
              </View>

              <View style={styles.rowBtns}>
                {slideIdx < SLIDES.length - 1 ? (
                  <DuButton
                    label="Próximo"
                    iconRight="arrow-forward"
                    onPress={() => setSlideIdx(slideIdx + 1)}
                    fullWidth
                  />
                ) : (
                  <DuButton
                    label="Começar agora"
                    iconRight="sparkles"
                    onPress={() => setStep('auth')}
                    fullWidth
                  />
                )}
              </View>
            </View>
          ) : null}

          {step === 'auth' ? (
            <DuCard style={styles.sectionGap}>
              <DuBadge label="Autenticação Simulada · Demo" tone="gold" icon="shield-checkmark" />
              <Text style={[styles.heading, { color: palette.text }]}>
                {authTab === 'login' ? 'Que bom ver você de volta' : 'Crie sua conta DuChef'}
              </Text>
              <Text style={[styles.sub, { color: palette.textSecondary }]}>
                Nenhuma credencial real é necessária — você pode avançar com os dados de demonstração.
              </Text>

              <View style={[styles.segmented, { backgroundColor: palette.surfaceMuted }]}>
                {(['login', 'signup'] as const).map((tab) => (
                  <Pressable
                    key={tab}
                    onPress={() => setAuthTab(tab)}
                    style={[
                      styles.segItem,
                      authTab === tab && { backgroundColor: palette.forest },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segText,
                        { color: authTab === tab ? '#FAF8F4' : palette.textSecondary },
                      ]}
                    >
                      {tab === 'login' ? 'Entrar' : 'Cadastrar'}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {authTab === 'signup' ? (
                <View style={styles.field}>
                  <Text style={[styles.label, { color: palette.textSecondary }]}>Nome completo</Text>
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                    placeholder="Seu nome"
                    placeholderTextColor={palette.textMuted}
                  />
                </View>
              ) : null}

              <View style={styles.field}>
                <Text style={[styles.label, { color: palette.textSecondary }]}>E-mail</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                />
              </View>

              <View style={styles.field}>
                <Text style={[styles.label, { color: palette.textSecondary }]}>Senha (demonstrativa)</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                />
              </View>

              <DuButton
                label={authTab === 'login' ? 'Entrar na demonstração' : 'Criar conta demonstrativa'}
                iconRight="arrow-forward"
                onPress={() => setStep('role')}
                fullWidth
              />
            </DuCard>
          ) : null}

          {step === 'role' ? (
            <View style={styles.sectionGap}>
              <Text style={[styles.heading, { color: palette.text }]}>
                Como você deseja usar o DuChef?
              </Text>
              <Text style={[styles.sub, { color: palette.textSecondary }]}>
                Você poderá alternar entre Cliente, Chef Pro e Administrador a qualquer momento.
              </Text>

              <Pressable
                onPress={() => setSelectedRole('client')}
                style={[
                  styles.choiceCard,
                  {
                    backgroundColor: palette.card,
                    borderColor: selectedRole === 'client' ? palette.champagne : palette.border,
                    borderWidth: selectedRole === 'client' ? 2 : 1,
                  },
                ]}
              >
                <View style={[styles.choiceIcon, { backgroundColor: palette.forest }]}>
                  <Ionicons name="wine-outline" size={24} color="#C9A66B" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.choiceTitle, { color: palette.text }]}>
                    Sou Cliente — quero contratar experiências
                  </Text>
                  <Text style={[styles.choiceSub, { color: palette.textSecondary }]}>
                    Jantares privados, churrascos, marmitas semanais, eventos e concierge AI.
                  </Text>
                </View>
                <Ionicons
                  name={selectedRole === 'client' ? 'checkmark-circle' : 'ellipse-outline'}
                  size={24}
                  color={selectedRole === 'client' ? palette.champagne : palette.borderStrong}
                />
              </Pressable>

              <Pressable
                onPress={() => setSelectedRole('pro')}
                style={[
                  styles.choiceCard,
                  {
                    backgroundColor: palette.card,
                    borderColor: selectedRole === 'pro' ? palette.champagne : palette.border,
                    borderWidth: selectedRole === 'pro' ? 2 : 1,
                  },
                ]}
              >
                <View style={[styles.choiceIcon, { backgroundColor: palette.champagne }]}>
                  <Ionicons name="flame-outline" size={24} color="#0F2E24" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.choiceTitle, { color: palette.text }]}>
                    Sou Profissional — DuChef Pro
                  </Text>
                  <Text style={[styles.choiceSub, { color: palette.textSecondary }]}>
                    Gerencie agenda, cardápios, clientes, faturamento e assistente Chef AI.
                  </Text>
                </View>
                <Ionicons
                  name={selectedRole === 'pro' ? 'checkmark-circle' : 'ellipse-outline'}
                  size={24}
                  color={selectedRole === 'pro' ? palette.champagne : palette.borderStrong}
                />
              </Pressable>

              <DuButton
                label="Continuar"
                iconRight="arrow-forward"
                onPress={() => setStep('location')}
                fullWidth
              />
            </View>
          ) : null}

          {step === 'location' ? (
            <View style={styles.sectionGap}>
              <Text style={[styles.heading, { color: palette.text }]}>Onde será sua experiência?</Text>
              <Text style={[styles.sub, { color: palette.textSecondary }]}>
                Selecione uma localização demonstrativa para encontrar chefs próximos a você.
              </Text>

              <View style={{ gap: 10 }}>
                {DEMO_LOCATIONS.map((loc) => {
                  const active = selectedLoc.neighborhood === loc.neighborhood;
                  return (
                    <Pressable
                      key={loc.neighborhood}
                      onPress={() => setSelectedLoc(loc)}
                      style={[
                        styles.locCard,
                        {
                          backgroundColor: palette.card,
                          borderColor: active ? palette.champagne : palette.border,
                          borderWidth: active ? 2 : 1,
                        },
                      ]}
                    >
                      <Ionicons
                        name="location"
                        size={20}
                        color={active ? palette.champagne : palette.textMuted}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.locTitle, { color: palette.text }]}>
                          {loc.neighborhood} · {loc.city}
                        </Text>
                        <Text style={[styles.locAddr, { color: palette.textMuted }]} numberOfLines={1}>
                          {loc.address}
                        </Text>
                      </View>
                      {active ? <DuBadge label="Selecionado" tone="gold" /> : null}
                    </Pressable>
                  );
                })}
              </View>

              <DuButton
                label="Definir localização"
                iconRight="arrow-forward"
                onPress={() => setStep('preferences')}
                fullWidth
              />
            </View>
          ) : null}

          {step === 'preferences' ? (
            <View style={styles.sectionGap}>
              <Text style={[styles.heading, { color: palette.text }]}>
                Quais sabores combinam com você?
              </Text>
              <Text style={[styles.sub, { color: palette.textSecondary }]}>
                Escolha suas categorias favoritas para personalizarmos as recomendações da Home.
              </Text>

              <View style={styles.chipsWrap}>
                {categories.map((cat) => (
                  <Chip
                    key={cat.id}
                    label={cat.name}
                    selected={prefs.includes(cat.id)}
                    icon={cat.icon as keyof typeof Ionicons.glyphMap}
                    onPress={() => togglePref(cat.id)}
                  />
                ))}
              </View>

              <DuButton
                label="Finalizar e explorar o DuChef"
                variant="gold"
                iconRight="sparkles"
                onPress={finishOnboarding}
                fullWidth
              />
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 18, alignItems: 'center' },
  container: { width: '100%', maxWidth: 560, gap: 18 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13.5,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 6,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 4,
  },
  sectionGap: {
    gap: 14,
  },
  slideCard: {
    height: 420,
    borderRadius: Radii.xl,
    overflow: 'hidden',
    backgroundColor: '#091E17',
  },
  slideImage: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    width: '100%',
    height: '100%',
  },
  slideGradient: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 24,
    gap: 10,
  },
  slideTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 28,
    lineHeight: 34,
    color: '#FAF8F4',
  },
  slideSub: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 21,
    color: 'rgba(250,248,244,0.84)',
  },
  slideDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  rowBtns: {
    marginTop: 4,
  },
  heading: {
    fontFamily: Fonts.displayBold,
    fontSize: 25,
    lineHeight: 32,
  },
  sub: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 20,
  },
  segmented: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radii.md,
  },
  segItem: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radii.sm,
    alignItems: 'center',
  },
  segText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13.5,
  },
  field: { gap: 6 },
  label: { fontFamily: Fonts.sansMedium, fontSize: 12.5 },
  input: {
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: Fonts.sans,
    fontSize: 14,
  },
  choiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: Radii.lg,
  },
  choiceIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 15,
  },
  choiceSub: {
    fontFamily: Fonts.sans,
    fontSize: 12.5,
    marginTop: 2,
    lineHeight: 18,
  },
  locCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: Radii.md,
  },
  locTitle: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
  },
  locAddr: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    marginTop: 2,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
