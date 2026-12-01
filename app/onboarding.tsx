import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Chip, InputField } from '@/src/components/ui/CleanPrimitives';
import { DEMO_LOCATIONS } from '@/src/data/seed';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, Radii, Spacing } from '@/src/theme/tokens';

export default function OnboardingScreen() {
  const { palette, userProfile, categories, updateUserProfile, setRole, showToast } = useDuChef();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState(userProfile.name);
  const [email, setEmail] = useState(userProfile.email);
  const [phone, setPhone] = useState(userProfile.phone);
  const [selectedLocIndex, setSelectedLocIndex] = useState(() => {
    const idx = DEMO_LOCATIONS.findIndex(
      (l) => l.city === userProfile.city && l.neighborhood === userProfile.neighborhood
    );
    return idx >= 0 ? idx : 0;
  });
  const [customAddress, setCustomAddress] = useState(userProfile.address);
  const [preferences, setPreferences] = useState<string[]>(userProfile.preferences);

  const primaryCategories = categories.filter((c) => c.active);

  const togglePref = (id: string) => {
    setPreferences((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleFinish = () => {
    const loc = DEMO_LOCATIONS[selectedLocIndex] ?? DEMO_LOCATIONS[0];
    updateUserProfile({
      name: name.trim() || userProfile.name,
      email: email.trim() || userProfile.email,
      phone: phone.trim() || userProfile.phone,
      city: loc.city,
      neighborhood: loc.neighborhood,
      address: customAddress.trim() || loc.address,
      preferences: preferences.length > 0 ? preferences : userProfile.preferences,
    });
    setRole('client');
    showToast('Perfil personalizado!', 'Suas preferências já estão ativas na página inicial.');
    router.replace('/client');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top', 'bottom']}>
      <View style={[styles.header, { borderBottomColor: palette.border }]}>
        <Pressable
          onPress={() => (step > 1 ? setStep((s) => (s === 3 ? 2 : 1)) : router.back())}
          hitSlop={10}
          style={[styles.iconBtn, { backgroundColor: palette.surfaceSecondary }]}
        >
          <Ionicons name="arrow-back" size={20} color={palette.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: palette.text }]}>Personalizar experiência</Text>
          <Text style={[styles.headerSub, { color: palette.textSecondary }]}>
            Etapa {step} de 3 · Demonstração local
          </Text>
        </View>
        <Pressable
          onPress={() => {
            setRole('client');
            router.replace('/client');
          }}
        >
          <Text style={[styles.skipText, { color: palette.primary }]}>Pular</Text>
        </Pressable>
      </View>

      <View style={[styles.progressTrack, { backgroundColor: palette.surfaceSecondary }]}>
        <View
          style={[
            styles.progressFill,
            { backgroundColor: palette.primary, width: `${(step / 3) * 100}%` },
          ]}
        />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {step === 1 ? (
          <View style={styles.section}>
            <Text style={[styles.stepTitle, { color: palette.text }]}>
              Como devemos chamar você?
            </Text>
            <Text style={[styles.stepDesc, { color: palette.textSecondary }]}>
              Estes dados são salvos apenas no navegador para personalizar saudações, reservas e propostas.
            </Text>
            <InputField label="Seu nome" value={name} onChangeText={setName} placeholder="Ex: Camila Duarte" />
            <InputField
              label="E-mail de contato (Demo)"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="nome@exemplo.com.br"
            />
            <InputField
              label="Telefone / WhatsApp (Demo)"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="(11) 99999-9999"
            />
          </View>
        ) : null}

        {step === 2 ? (
          <View style={styles.section}>
            <Text style={[styles.stepTitle, { color: palette.text }]}>
              Onde os chefs vão atender você?
            </Text>
            <Text style={[styles.stepDesc, { color: palette.textSecondary }]}>
              Escolha uma região demonstrativa para calcular distância e disponibilidade.
            </Text>
            <View style={{ gap: 10 }}>
              {DEMO_LOCATIONS.map((loc, idx) => {
                const selected = idx === selectedLocIndex;
                return (
                  <Pressable
                    key={`${loc.city}-${loc.neighborhood}`}
                    onPress={() => {
                      setSelectedLocIndex(idx);
                      setCustomAddress(loc.address);
                    }}
                    style={[
                      styles.locationCard,
                      {
                        backgroundColor: selected ? palette.primarySoft : palette.surface,
                        borderColor: selected ? palette.primary : palette.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={selected ? 'radio-button-on' : 'radio-button-off'}
                      size={20}
                      color={selected ? palette.primary : palette.textMuted}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.locTitle, { color: palette.text }]}>
                        {loc.neighborhood} · {loc.city}
                      </Text>
                      <Text style={[styles.locSub, { color: palette.textSecondary }]}>
                        {loc.address}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
            <InputField
              label="Complemento ou endereço personalizado"
              value={customAddress}
              onChangeText={setCustomAddress}
              placeholder="Rua, número e complemento"
            />
          </View>
        ) : null}

        {step === 3 ? (
          <View style={styles.section}>
            <Text style={[styles.stepTitle, { color: palette.text }]}>
              Quais experiências mais combinam com você?
            </Text>
            <Text style={[styles.stepDesc, { color: palette.textSecondary }]}>
              Selecione uma ou mais categorias para ordenarmos as recomendações da página inicial.
            </Text>
            <View style={styles.chipsWrap}>
              {primaryCategories.map((cat) => (
                <Chip
                  key={cat.id}
                  label={cat.name}
                  icon={cat.icon as keyof typeof Ionicons.glyphMap}
                  selected={preferences.includes(cat.id)}
                  onPress={() => togglePref(cat.id)}
                />
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: palette.border, backgroundColor: palette.surface }]}>
        {step < 3 ? (
          <Button
            label="Continuar"
            fullWidth
            iconRight="arrow-forward"
            onPress={() => setStep((s) => (s === 1 ? 2 : 3))}
          />
        ) : (
          <Button
            label="Salvar e entrar como Cliente"
            fullWidth
            icon="checkmark-circle-outline"
            onPress={handleFinish}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: Spacing.xl,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontFamily: Fonts.bold, fontSize: 16 },
  headerSub: { fontFamily: Fonts.regular, fontSize: 13 },
  skipText: { fontFamily: Fonts.semiBold, fontSize: 14 },
  progressTrack: { height: 4, width: '100%' },
  progressFill: { height: 4 },
  content: {
    padding: Spacing.xl,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
    paddingBottom: 40,
  },
  section: { gap: 16 },
  stepTitle: { fontFamily: Fonts.bold, fontSize: 22, lineHeight: 28 },
  stepDesc: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 21 },
  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  locTitle: { fontFamily: Fonts.semiBold, fontSize: 15 },
  locSub: { fontFamily: Fonts.regular, fontSize: 13, marginTop: 2 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: 14,
    borderTopWidth: 1,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
});
