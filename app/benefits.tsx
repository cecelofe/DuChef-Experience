import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  Button,
  Divider,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { SemanticIcon } from '@/src/components/ui/GastronomyIcon';
import { PageHeader, ResponsiveGrid, ScreenScroll, SectionCard, StatTile } from '@/src/components/ui/Layout';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useDemoData } from '@/src/store/DemoDataContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii } from '@/src/theme/tokens';

const CLUB_TIERS = [
  {
    id: 'essencial',
    name: 'Clube Essencial',
    price: 19.9,
    benefits: ['5% OFF em contratações', 'Prioridade em ofertas demo', 'Suporte estendido'],
  },
  {
    id: 'premium',
    name: 'Clube Premium',
    price: 39.9,
    benefits: ['10% OFF em contratações', 'Chef fixo com desconto', 'Atendimento prioritário'],
  },
  {
    id: 'familia',
    name: 'Clube Família',
    price: 59.9,
    benefits: ['12% OFF em refeições semanais', 'Planejamento familiar', 'Brinde demonstrativo'],
  },
];

export default function BenefitsScreen() {
  const router = useRouter();
  const { isDesktop } = useResponsive();
  const { palette, userProfile, bookings, coupons, showToast } = useDuChef();
  const {
    giftCards: allGiftCards,
    loyalty,
    issueGiftCard,
    redeemGiftCard,
    redeemLoyaltyPoints,
  } = useDemoData();

  const [giftAmount, setGiftAmount] = useState('100');
  const [giftTo, setGiftTo] = useState('');
  const [selectedTier, setSelectedTier] = useState('premium');
  const giftCards = allGiftCards.filter(
    (card) => card.recipientName === userProfile.name
  );
  const loyaltyAccount = loyalty.find((account) => account.ownerName === userProfile.name);

  // Points are calculated only from the demo client's own completed bookings.
  const completed = bookings.filter(
    (b) => b.clientName === userProfile.name && b.status === 'concluido'
  );
  const bookingPoints = completed.reduce(
    (acc, b) => acc + Math.floor(b.totalPriceCents / 1000),
    0
  );
  const points = loyaltyAccount?.points ?? bookingPoints;
  const tier =
    loyaltyAccount?.level ??
    (points >= 500 ? 'Diamante' : points >= 150 ? 'Ouro' : points >= 50 ? 'Prata' : 'Bronze');
  const referralCode = useMemo(() => {
    const base = userProfile.name
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-zA-Z]/g, '')
      .slice(0, 6)
      .toUpperCase();
    return `DUCHEF-${base || 'DEMO'}35`;
  }, [userProfile.name]);

  const createGiftCard = () => {
    const parsed = Number(giftAmount);
    if (!Number.isFinite(parsed) || parsed < 20 || parsed > 1000) {
      showToast('Valor inválido', 'Informe um valor demonstrativo entre R$ 20 e R$ 1.000.', 'warning');
      return;
    }
    if (!giftTo.trim()) {
      showToast('Informe o destinatário', 'O nome é usado apenas neste dispositivo.', 'warning');
      return;
    }
    const card = issueGiftCard({
      amountCents: Math.round(parsed * 100),
      recipientName: giftTo.trim(),
      recipientEmail: `${giftTo.trim().toLowerCase().replace(/\s+/g, '.')}@exemplo.com.br`,
    });
    setGiftTo('');
    showToast('Vale-presente demonstrativo gerado', card.code, 'success');
  };

  const shareReferral = async () => {
    try {
      await Share.share({
        message: `Use meu código ${referralCode} no DuChef (demonstração) e ganhe benefícios fictícios.`,
      });
      showToast('Convite compartilhado', 'Nenhum crédito real foi gerado.', 'info');
    } catch {
      showToast('Compartilhamento indisponível', 'Copie o código manualmente.', 'warning');
    }
  };

  const exportSummary = async () => {
    try {
      await Share.share({
        message: `DuChef — Resumo comercial (Demo)\nCliente: ${userProfile.name}\nPontos: ${points}\nNível: ${tier}\nPedidos concluídos: ${completed.length}\nCupons ativos: ${coupons.filter((c) => c.active).map((c) => c.code).join(', ')}`,
      });
      showToast('Resumo compartilhado', 'Exportação demonstrativa em texto.', 'info');
    } catch {
      showToast('Exportação indisponível', 'Este ambiente não permite compartilhar.', 'warning');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      <ScreenScroll>
        <PageHeader
          title="Benefícios"
          kicker="PROGRAMA DEMONSTRATIVO"
          subtitle="Cupons, fidelidade, indicação, vale-presente e clube. Nenhum crédito real é emitido."
          icon="fidelidade"
          onBack={() => router.back()}
        />

        <ResponsiveGrid columns={isDesktop ? 3 : 2} gap={12}>
          <StatTile label="Pontos demo" value={String(points)} icon="fidelidade" tone="primary" />
          <StatTile label="Nível" value={tier} icon="clube" tone="success" />
          <StatTile label="Cupons ativos" value={String(coupons.filter((c) => c.active).length)} icon="gift" />
        </ResponsiveGrid>

        <View style={{ marginTop: 16 }}>
          <SectionCard title="Cupons disponíveis" subtitle="Regras de expiração e mínimo demonstrativas" icon="gift">
            {coupons.map((coupon) => (
              <View key={coupon.code} style={[styles.couponRow, { borderColor: palette.border }]}>
                <View style={[styles.couponIcon, { backgroundColor: palette.primarySoft }]}>
                  <SemanticIcon name="gift" size={18} color={palette.primary} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.couponCode, { color: palette.text }]}>{coupon.code}</Text>
                  <Text style={[styles.hint, { color: palette.textSecondary }]}>{coupon.description}</Text>
                  <Text style={[styles.hint, { color: palette.textMuted }]}>
                    Mínimo {formatBRL(coupon.minOrder)} · Usos demo: {coupon.usageCount}
                  </Text>
                </View>
                <StatusPill
                  label={coupon.active ? 'Ativo' : 'Inativo'}
                  tone={coupon.active ? 'success' : 'neutral'}
                />
                <Button
                  label="Usar"
                  size="sm"
                  variant="outline"
                  onPress={() => {
                    if (!coupon.active) {
                      showToast('Cupom inativo', 'Este cupom está expirado na demonstração.', 'warning');
                      return;
                    }
                    router.push('/client/explore');
                  }}
                />
              </View>
            ))}
          </SectionCard>
        </View>

        <View style={{ marginTop: 12 }}>
          <ResponsiveGrid columns={isDesktop ? 2 : 1} gap={12}>
            <SectionCard title="Vale-presente demonstrativo" icon="gift">
              <Text style={[styles.label, { color: palette.text }]}>Valor (R$)</Text>
              <TextInput
                value={giftAmount}
                onChangeText={setGiftAmount}
                keyboardType="numeric"
                style={[
                  styles.input,
                  { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary },
                ]}
              />
              <Text style={[styles.label, { color: palette.text }]}>Para quem?</Text>
              <TextInput
                value={giftTo}
                onChangeText={setGiftTo}
                placeholder="Nome do destinatário"
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.input,
                  { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary },
                ]}
              />
              <Button label="Gerar vale-presente" onPress={createGiftCard} />
              {giftCards.map((card) => (
                <View
                  key={card.code}
                  style={[styles.giftCard, { backgroundColor: palette.primarySoft, borderColor: palette.primary }]}
                >
                  <Text style={[styles.couponCode, { color: palette.primary }]}>{card.code}</Text>
                  <Text style={[styles.hint, { color: palette.textSecondary }]}>
                    Saldo {formatBRL(card.balanceCents / 100)} de {formatBRL(card.amountCents / 100)} para{' '}
                    {card.recipientName} · não é um crédito real
                  </Text>
                  {card.status === 'ativo' && card.balanceCents >= 2000 ? (
                    <Button
                      label="Resgatar R$ 20 (demo)"
                      size="sm"
                      variant="outline"
                      onPress={() => {
                        const ok = redeemGiftCard(card.code, 2000);
                        showToast(
                          ok ? 'Resgate demonstrativo' : 'Resgate indisponível',
                          ok ? 'Saldo atualizado localmente.' : 'Verifique o saldo do vale.',
                          ok ? 'success' : 'warning'
                        );
                      }}
                    />
                  ) : null}
                </View>
              ))}
            </SectionCard>

            <SectionCard title="Indique e ganhe" icon="indicacao">
              <Text style={[styles.hint, { color: palette.textSecondary }]}>
                Compartilhe seu código demonstrativo. O bônus é fictício e não gera saldo real.
              </Text>
              <View style={[styles.referralBox, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}>
                <Text style={[styles.referralCode, { color: palette.primary }]}>{referralCode}</Text>
                <Pressable onPress={shareReferral} accessibilityLabel="Compartilhar código de indicação">
                  <Ionicons name="share-social-outline" size={20} color={palette.primary} />
                </Pressable>
              </View>
              <Divider />
              <Text style={[styles.label, { color: palette.text }]}>Como os pontos funcionam</Text>
              <Text style={[styles.hint, { color: palette.textSecondary }]}>
                1 ponto a cada R$ 10 em contratações concluídas na demonstração. O nível é recalculado
                localmente e nunca é enviado a um programa real.
              </Text>
              <Button label="Exportar resumo comercial" variant="outline" icon="share-outline" onPress={exportSummary} />
            </SectionCard>
          </ResponsiveGrid>
        </View>

        <View style={{ marginTop: 12 }}>
          <SectionCard title="Extrato de fidelidade" subtitle="Ledger local de pontos demonstrativo" icon="fidelidade">
            <View style={styles.wrapRow}>
              <StatusPill label={`${points} pontos`} tone="primary" />
              <StatusPill label={`Nível ${tier}`} tone="success" />
            </View>
            <Button
              label="Resgatar 50 pontos (demo)"
              size="sm"
              variant="outline"
              disabled={!loyaltyAccount || points < 50}
              onPress={() => {
                if (!loyaltyAccount) return;
                const ok = redeemLoyaltyPoints(loyaltyAccount.id, 50, 'Resgate de benefício demo');
                showToast(
                  ok ? 'Pontos resgatados' : 'Saldo insuficiente',
                  ok ? 'O ledger local foi atualizado.' : 'Acumule mais pontos na demonstração.',
                  ok ? 'success' : 'warning'
                );
              }}
            />
            {(loyaltyAccount?.entries ?? []).slice(0, 6).map((entry) => (
              <View key={entry.id} style={styles.orderRow}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.orderCode, { color: palette.text }]}>{entry.reason}</Text>
                  <Text style={[styles.hint, { color: palette.textMuted }]}>
                    {entry.date} · {entry.type}
                  </Text>
                </View>
                <Text style={[styles.orderTotal, { color: entry.type === 'resgate' ? palette.danger : palette.success }]}>
                  {entry.type === 'resgate' ? '-' : '+'}{entry.points}
                </Text>
              </View>
            ))}
          </SectionCard>
        </View>

        <View style={{ marginTop: 12 }}>
          <SectionCard title="Clube de benefícios" subtitle="Assinaturas demonstrativas" icon="clube">
            <ResponsiveGrid columns={isDesktop ? 3 : 1} gap={12}>
              {CLUB_TIERS.map((club) => (
                <Pressable
                  key={club.id}
                  onPress={() => {
                    setSelectedTier(club.id);
                    showToast('Plano selecionado (Demo)', club.name, 'info');
                  }}
                  style={[
                    styles.clubCard,
                    {
                      backgroundColor: selectedTier === club.id ? palette.primarySoft : palette.surface,
                      borderColor: selectedTier === club.id ? palette.primary : palette.border,
                    },
                  ]}
                >
                  <Text style={[styles.clubName, { color: palette.text }]}>{club.name}</Text>
                  <Text style={[styles.clubPrice, { color: palette.primary }]}>
                    {formatBRL(club.price)}/mês
                  </Text>
                  {club.benefits.map((benefit) => (
                    <View key={benefit} style={styles.benefitRow}>
                      <Ionicons name="checkmark" size={14} color={palette.success} />
                      <Text style={[styles.hint, { color: palette.textSecondary, flex: 1 }]}>{benefit}</Text>
                    </View>
                  ))}
                  {selectedTier === club.id ? <StatusPill label="Selecionado (Demo)" tone="primary" /> : null}
                </Pressable>
              ))}
            </ResponsiveGrid>
          </SectionCard>
        </View>

        <View style={{ marginTop: 12 }}>
          <SectionCard title="Menus por QR Code" icon="qr" tone="secondary">
            <View style={styles.exportRow}>
              <View style={[styles.qrDemo, { borderColor: palette.borderStrong, backgroundColor: palette.surfaceSecondary }]}>
                <Ionicons name="qr-code-outline" size={48} color={palette.textMuted} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.hint, { color: palette.textSecondary }]}>
                  O QR Code é ilustrativo nesta demonstração. Em produção, o cardápio público seria
                  servido por um link assinado com atribuição de fonte.
                </Text>
                <Button
                  label="Compartilhar cardápio demo"
                  size="sm"
                  variant="outline"
                  onPress={async () => {
                    try {
                      await Share.share({ message: 'Cardápio DuChef (demonstração) — pratos e preços por pessoa.' });
                    } catch {
                      showToast('Compartilhamento indisponível', 'Use o navegador para copiar manualmente.', 'warning');
                    }
                  }}
                />
              </View>
            </View>
          </SectionCard>
        </View>

        <View style={{ marginTop: 12 }}>
          <SectionCard title="Aviso" icon="seguranca_alimentar" tone="secondary">
            <Text style={[styles.hint, { color: palette.textMuted }]}>
              Todos os benefícios desta tela são simulações locais. Não há emissão de créditos,
              cobranças, assinaturas ou vantagens reais.
            </Text>
          </SectionCard>
        </View>
      </ScreenScroll>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { fontFamily: Fonts.regular, fontSize: 12.5, lineHeight: 18 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  label: { fontFamily: Fonts.semiBold, fontSize: 13.5 },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(128,128,128,0.25)',
  },
  orderCode: { fontFamily: Fonts.semiBold, fontSize: 13 },
  orderTotal: { fontFamily: Fonts.bold, fontSize: 13.5 },
  couponRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  couponIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  couponCode: { fontFamily: Fonts.bold, fontSize: 14, letterSpacing: 0.4 },
  input: {
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: Fonts.regular,
    fontSize: 14,
  },
  giftCard: { borderRadius: Radii.md, borderWidth: 1, padding: 11, gap: 2 },
  referralBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 13,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  referralCode: { fontFamily: Fonts.bold, fontSize: 17, letterSpacing: 0.6 },
  clubCard: { borderRadius: Radii.lg, borderWidth: 1, padding: 14, gap: 6 },
  clubName: { fontFamily: Fonts.bold, fontSize: 16 },
  clubPrice: { fontFamily: Fonts.bold, fontSize: 15 },
  benefitRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  exportRow: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  qrDemo: {
    width: 92,
    height: 92,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
