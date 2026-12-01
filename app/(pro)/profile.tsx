import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  CleanImage,
  Divider,
  SectionTitle,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii } from '@/src/theme/tokens';

export default function ProProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    palette,
    themeMode,
    toggleTheme,
    chefs,
    reviews,
    proSettings,
    proPlans,
    updateProChefProfile,
    requestSimulatedWithdrawal,
    switchProPlan,
    setRole,
  } = useDuChef();

  const chef = chefs.find((c) => c.id === proSettings.activeChefId) ?? chefs[0];
  const chefReviews = reviews.filter((r) => r.chefId === chef.id);

  const [bio, setBio] = useState(chef.bio);
  const [withdrawModal, setWithdrawModal] = useState(false);
  const [withdrawAmt, setWithdrawAmt] = useState('1500');

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 12, 20), paddingBottom: 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {/* Chef Identity */}
          <View style={styles.chefRow}>
            <CleanImage uri={chef.avatar} style={styles.avatar} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: palette.text }]}>{chef.name}</Text>
              <Text style={[styles.sub, { color: palette.textSecondary }]}>{chef.specialty}</Text>
              <Text style={[styles.sub, { color: palette.textMuted }]}>
                ★ {chef.rating.toFixed(2)} ({chefReviews.length} avaliações)
              </Text>
            </View>
          </View>

          <Divider />

          {/* Carteira demonstrativa */}
          <View style={[styles.walletBox, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.secTitle, { color: palette.text }]}>Carteira demonstrativa</Text>
              <StatusPill label="Simulação" tone="neutral" />
            </View>
            <Text style={[styles.walletVal, { color: palette.primary }]}>
              {formatBRL(proSettings.walletBalance)}
            </Text>
            <Text style={[styles.sub, { color: palette.textMuted }]}>
              A liberar: {formatBRL(proSettings.pendingBalance)}
            </Text>
            <Button
              label="Solicitar saque simulado"
              onPress={() => setWithdrawModal(true)}
            />
          </View>

          {/* Cadastro profissional */}
          <View style={{ gap: 10 }}>
            <SectionTitle title="Cadastro profissional" />
            <TextInput
              value={bio}
              onChangeText={setBio}
              multiline
              style={[
                styles.input,
                { minHeight: 80, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary },
              ]}
            />
            <Button
              label="Salvar apresentação"
              variant="outline"
              onPress={() => updateProChefProfile(chef.id, { bio })}
            />
          </View>

          <Divider />

          {/* Planos de assinatura */}
          <View style={{ gap: 12 }}>
            <SectionTitle title="Planos DuChef Pro" />
            {proPlans.map((plan) => {
              const current = proSettings.activePlanId === plan.id;
              return (
                <View
                  key={plan.id}
                  style={[
                    styles.planBox,
                    {
                      backgroundColor: current ? palette.primarySoft : palette.surface,
                      borderColor: current ? palette.primary : palette.border,
                    },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.planName, { color: palette.text }]}>{plan.name}</Text>
                    {current ? <StatusPill label="Atual" tone="primary" /> : null}
                  </View>
                  <Text style={[styles.sub, { color: palette.textSecondary }]}>
                    {plan.monthlyPrice === 0 ? 'Gratuito' : `${formatBRL(plan.monthlyPrice)}/mês`} · Comissão {plan.commissionRate}%
                  </Text>
                  {!current ? (
                    <Button
                      label={`Selecionar ${plan.name}`}
                      variant="outline"
                      size="sm"
                      onPress={() => switchProPlan(plan.id)}
                    />
                  ) : null}
                </View>
              );
            })}
          </View>

          <Divider />

          {/* Theme & Role Switch */}
          <View style={styles.rowBetween}>
            <Text style={[styles.planName, { color: palette.text }]}>Modo escuro</Text>
            <Switch
              value={themeMode === 'dark'}
              onValueChange={toggleTheme}
              trackColor={{ false: palette.borderStrong, true: palette.primary }}
            />
          </View>

          <View style={{ gap: 10 }}>
            <Button
              label="Ver como Cliente"
              variant="outline"
              onPress={() => {
                setRole('client');
                router.push('/(client)');
              }}
              fullWidth
            />
            <Button
              label="Abrir Painel Admin"
              variant="outline"
              onPress={() => {
                setRole('admin');
                router.push('/admin');
              }}
              fullWidth
            />
          </View>
        </View>
      </ScrollView>

      <Modal visible={withdrawModal} transparent animationType="fade" onRequestClose={() => setWithdrawModal(false)}>
        <View style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}>
          <View style={[styles.modalSheet, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.secTitle, { color: palette.text }]}>Saque simulado</Text>
              <Pressable onPress={() => setWithdrawModal(false)}>
                <Ionicons name="close" size={22} color={palette.textSecondary} />
              </Pressable>
            </View>
            <TextInput
              value={withdrawAmt}
              onChangeText={setWithdrawAmt}
              keyboardType="numeric"
              style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
            />
            <Button
              label="Confirmar saque demonstrativo"
              onPress={() => {
                if (requestSimulatedWithdrawal(parseFloat(withdrawAmt) || 0, 'Pix Demo')) {
                  setWithdrawModal(false);
                }
              }}
              fullWidth
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 18, alignItems: 'center' },
  container: { width: '100%', maxWidth: 820, gap: 20 },
  chefRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 64, height: 64, borderRadius: 32 },
  name: { fontFamily: Fonts.bold, fontSize: 21 },
  sub: { fontFamily: Fonts.regular, fontSize: 14 },
  walletBox: { borderRadius: Radii.lg, borderWidth: 1, padding: 18, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  secTitle: { fontFamily: Fonts.bold, fontSize: 18 },
  walletVal: { fontFamily: Fonts.bold, fontSize: 30 },
  input: { borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 13, paddingVertical: 11, fontFamily: Fonts.regular, fontSize: 15 },
  planBox: { borderRadius: Radii.md, borderWidth: 1, padding: 14, gap: 8 },
  planName: { fontFamily: Fonts.bold, fontSize: 16 },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalSheet: { width: '100%', maxWidth: 420, borderRadius: Radii.xl, borderWidth: 1, padding: 20, gap: 14 },
});
