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
    verificationProfiles,
    updateProChefProfile,
    submitVerificationProfile,
    requestSimulatedWithdrawal,
    switchProPlan,
    setRole,
  } = useDuChef();

  const chef = chefs.find((c) => c.id === proSettings.activeChefId) ?? chefs[0];
  const chefReviews = reviews.filter((r) => r.chefId === chef.id);
  const myVerif = verificationProfiles.find((v) => v.chefId === chef.id);

  const [legalName, setLegalName] = useState(myVerif?.legalName ?? chef.name);
  const [docMasked, setDocMasked] = useState(myVerif?.documentMasked ?? 'CPF •••.456.789-00 (Demo)');
  const [training, setTraining] = useState(myVerif?.training ?? 'Boas Práticas e Manipulação Segura de Alimentos');

  const [name, setName] = useState(chef.name);
  const [specialty, setSpecialty] = useState(chef.specialty);
  const [neighborhood, setNeighborhood] = useState(chef.neighborhood);
  const [city, setCity] = useState(chef.city);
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
            <Text style={[styles.sub, { color: palette.textSecondary }]}>Nome profissional</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              style={[
                styles.input,
                { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary },
              ]}
            />
            <Text style={[styles.sub, { color: palette.textSecondary }]}>Especialidade principal</Text>
            <TextInput
              value={specialty}
              onChangeText={setSpecialty}
              style={[
                styles.input,
                { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary },
              ]}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={[styles.sub, { color: palette.textSecondary }]}>Bairro base</Text>
                <TextInput
                  value={neighborhood}
                  onChangeText={setNeighborhood}
                  style={[
                    styles.input,
                    { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary },
                  ]}
                />
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={[styles.sub, { color: palette.textSecondary }]}>Cidade</Text>
                <TextInput
                  value={city}
                  onChangeText={setCity}
                  style={[
                    styles.input,
                    { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary },
                  ]}
                />
              </View>
            </View>
            <Text style={[styles.sub, { color: palette.textSecondary }]}>Apresentação / Bio</Text>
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
              label="Salvar cadastro profissional"
              variant="outline"
              onPress={() =>
                updateProChefProfile(chef.id, {
                  name: name.trim() || chef.name,
                  specialty: specialty.trim() || chef.specialty,
                  neighborhood: neighborhood.trim() || chef.neighborhood,
                  city: city.trim() || chef.city,
                  bio: bio.trim() || chef.bio,
                })
              }
            />
          </View>

          <Divider />

          {/* Extrato de transações */}
          <View style={{ gap: 10 }}>
            <SectionTitle title="Extrato de transações" subtitle={`${proSettings.transactions.length} movimentações`} />
            {proSettings.transactions.map((tx) => (
              <View
                key={tx.id}
                style={[styles.txRow, { backgroundColor: palette.surface, borderColor: palette.border }]}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.planName, { color: palette.text, fontSize: 14.5 }]}>{tx.title}</Text>
                  <Text style={[styles.sub, { color: palette.textMuted, fontSize: 13 }]}>
                    {tx.date} · {tx.status === 'concluido' ? 'Concluído' : 'Processando'}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.planName,
                    { color: tx.amount >= 0 ? palette.success : palette.danger },
                  ]}
                >
                  {tx.amount >= 0 ? `+${formatBRL(tx.amount)}` : `-${formatBRL(Math.abs(tx.amount))}`}
                </Text>
              </View>
            ))}
          </View>

          <Divider />

          {/* Avaliações recebidas */}
          <View style={{ gap: 10 }}>
            <SectionTitle title="Avaliações recebidas" subtitle={`${chefReviews.length} comentários`} />
            {chefReviews.slice(0, 6).map((rev) => (
              <View
                key={rev.id}
                style={[styles.txRow, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border, flexDirection: 'column', alignItems: 'stretch', gap: 4 }]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.planName, { color: palette.text, fontSize: 14.5 }]}>{rev.authorName}</Text>
                  <Text style={[styles.sub, { color: palette.text }]}>★ {rev.rating.toFixed(1)}</Text>
                </View>
                <Text style={[styles.sub, { color: palette.textMuted, fontSize: 12.5 }]}>
                  {rev.eventType} · {rev.date}
                </Text>
                <Text style={[styles.sub, { color: palette.textSecondary }]}>{rev.comment}</Text>
              </View>
            ))}
          </View>

          <Divider />

          {/* Dossiê de Verificação (Demo) */}
          <View style={[styles.walletBox, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.secTitle, { color: palette.text }]}>Verificação & Segurança Alimentar</Text>
              <StatusPill
                label={
                  myVerif?.sanitaryDocStatus === 'revisado_demo'
                    ? 'Revisado Demo'
                    : myVerif?.sanitaryDocStatus === 'pendente_demo'
                      ? 'Em análise Demo'
                      : 'Demonstrativo'
                }
                tone={myVerif?.sanitaryDocStatus === 'revisado_demo' ? 'success' : 'warning'}
              />
            </View>
            <Text style={[styles.sub, { color: palette.textMuted }]}>
              Sem validação documental real/KYC neste ambiente demonstrativo.
            </Text>
            <TextInput
              value={legalName}
              onChangeText={setLegalName}
              placeholder="Razão social ou nome completo"
              style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surface }]}
            />
            <TextInput
              value={docMasked}
              onChangeText={setDocMasked}
              placeholder="Documento mascarado (CPF/CNPJ Demo)"
              style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surface }]}
            />
            <TextInput
              value={training}
              onChangeText={setTraining}
              placeholder="Formação sanitária / manipulação"
              style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surface }]}
            />
            <Button
              label="Enviar dossiê para revisão (Demo)"
              variant="outline"
              onPress={() =>
                submitVerificationProfile({
                  chefId: chef.id,
                  legalName: legalName.trim() || chef.name,
                  documentType: myVerif?.documentType ?? 'CPF_DEMO',
                  documentMasked: docMasked.trim() || 'CPF •••.456.789-00 (Demo)',
                  training: training.trim() || 'Boas Práticas ANVISA',
                  certifications: myVerif?.certifications ?? ['Manipulação Segura de Alimentos'],
                  sanitaryDocStatus: 'pendente_demo',
                  bankInfoMasked: myVerif?.bankInfoMasked ?? 'Chave Pix Demo',
                  serviceAreaKm: myVerif?.serviceAreaKm ?? 20,
                  termsAcceptedAt: myVerif?.termsAcceptedAt ?? new Date().toISOString(),
                })
              }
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
                  <View style={{ gap: 4 }}>
                    {plan.features.map((feat) => (
                      <View key={feat} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Ionicons name="checkmark-circle-outline" size={16} color={palette.primary} />
                        <Text style={[styles.sub, { color: palette.text, flex: 1 }]}>{feat}</Text>
                      </View>
                    ))}
                  </View>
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
                router.push('/client');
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
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: Radii.md,
    padding: 13,
  },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalSheet: { width: '100%', maxWidth: 420, borderRadius: Radii.xl, borderWidth: 1, padding: 20, gap: 14 },
});
