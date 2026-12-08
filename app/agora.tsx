import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Button,
  CleanImage,
  Divider,
  ErrorBanner,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { SemanticIcon } from '@/src/components/ui/GastronomyIcon';
import { PageHeader, ResponsiveGrid, ScreenScroll, SectionCard, StatTile } from '@/src/components/ui/Layout';
import { useResponsive } from '@/src/hooks/useResponsive';
import { estimateApproximateEtaMinutes } from '@/src/services/live/geo';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';
import { Chef } from '@/src/types/duchef';

type RequestState = 'idle' | 'searching' | 'accepted' | 'declined' | 'expired';

export default function AgoraScreen() {
  const router = useRouter();
  const { isDesktop } = useResponsive();
  const { palette, chefs, userProfile, showToast } = useDuChef();
  const [selectedChefId, setSelectedChefId] = useState<string | null>(null);
  const [guests, setGuests] = useState(4);
  const [requestState, setRequestState] = useState<RequestState>('idle');
  const [countdown, setCountdown] = useState(30);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const availableNow = useMemo(
    () =>
      chefs
        .filter((c) => c.approvalStatus === 'approved' && c.availableToday)
        .sort((a, b) => a.distanceKm - b.distanceKm),
    [chefs]
  );

  const selectedChef = availableNow.find((c) => c.id === selectedChefId) ?? availableNow[0] ?? null;

  const alternatives = useMemo(
    () => availableNow.filter((c) => c.id !== selectedChef?.id).slice(0, 4),
    [availableNow, selectedChef?.id]
  );

  const clearTimers = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (countdownRef.current) clearInterval(countdownRef.current);
    timerRef.current = null;
    countdownRef.current = null;
  };

  useEffect(() => clearTimers, []);

  const startRequest = () => {
    if (!selectedChef) return;
    clearTimers();
    setRequestState('searching');
    setCountdown(30);
    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (countdownRef.current) clearInterval(countdownRef.current);
          setRequestState('expired');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    timerRef.current = setTimeout(() => {
      clearTimers();
      setRequestState('accepted');
      showToast('Profissional aceitou (Demo)', `${selectedChef.name} está disponível agora.`, 'success');
    }, 2200);
  };

  const forceDecline = () => {
    clearTimers();
    setRequestState('declined');
    showToast('Recusa simulada', 'Escolha um profissional alternativo.', 'info');
  };

  const reset = () => {
    clearTimers();
    setRequestState('idle');
    setCountdown(30);
  };

  const etaMinutes = selectedChef
    ? estimateApproximateEtaMinutes(selectedChef.distanceKm)
    : 0;

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      <ScreenScroll>
        <PageHeader
          title="DuChef Agora"
          kicker="CONTRATAÇÃO IMEDIATA · DEMONSTRAÇÃO"
          subtitle="Profissionais disponíveis agora para atender hoje. Nenhum atendimento real é acionado."
          icon="cozinha"
          onBack={() => router.back()}
          right={<StatusPill label={`${availableNow.length} disponíveis`} tone="success" />}
        />

        <ResponsiveGrid columns={isDesktop ? 3 : 2} gap={12}>
          <StatTile label="Disponíveis agora" value={String(availableNow.length)} icon="chef" tone="success" />
          <StatTile label="Sua região" value={userProfile.neighborhood} icon="localizacao" tone="primary" />
          <StatTile
            label="ETA médio"
            value={`~${Math.max(
              8,
              Math.round(
                availableNow.reduce((acc, c) => acc + estimateApproximateEtaMinutes(c.distanceKm), 0) /
                  Math.max(1, availableNow.length)
              )
            )} min`}
            icon="rastreamento"
          />
        </ResponsiveGrid>

        <View style={{ marginTop: 16 }}>
          <SectionCard
            title="Escolha quem pode atender agora"
            subtitle="Disponibilidade demonstrativa baseada na agenda local"
            icon="agenda"
          >
            <ResponsiveGrid columns={isDesktop ? 3 : 1} gap={12}>
              {availableNow.slice(0, isDesktop ? 9 : 6).map((chef) => (
                <ChefQuickCard
                  key={chef.id}
                  chef={chef}
                  selected={selectedChef?.id === chef.id}
                  onSelect={() => {
                    setSelectedChefId(chef.id);
                    reset();
                  }}
                />
              ))}
            </ResponsiveGrid>
            {availableNow.length === 0 ? (
              <ErrorBanner
                title="Nenhum profissional disponível agora"
                message="Ajuste a região ou tente novamente mais tarde na demonstração."
                tone="warning"
              />
            ) : null}
          </SectionCard>
        </View>

        {selectedChef ? (
          <View style={{ marginTop: 16 }}>
            <SectionCard title="Solicitação imediata" icon="rastreamento">
              <View style={styles.chefSummary}>
                <CleanImage uri={selectedChef.avatar} style={styles.avatar} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.chefName, { color: palette.text }]}>{selectedChef.name}</Text>
                  <Text style={[styles.hint, { color: palette.textSecondary }]}>
                    {selectedChef.specialty} · {selectedChef.distanceKm} km · ETA ~{etaMinutes} min
                  </Text>
                  <View style={styles.wrapRow}>
                    <StatusPill label={`★ ${selectedChef.rating.toFixed(2)}`} tone="success" />
                    <StatusPill label={`Atende até ${selectedChef.maxGuests}`} tone="neutral" />
                    <StatusPill label={selectedChef.neighborhood} tone="info" />
                  </View>
                </View>
              </View>

              <Divider />

              <Text style={[styles.label, { color: palette.text }]}>Quantos convidados?</Text>
              <View style={styles.stepperRow}>
                <Pressable
                  onPress={() => setGuests((g) => Math.max(1, g - 1))}
                  style={[styles.stepperBtn, { borderColor: palette.borderStrong }]}
                  accessibilityLabel="Diminuir convidados"
                >
                  <Ionicons name="remove" size={18} color={palette.text} />
                </Pressable>
                <Text style={[styles.stepperValue, { color: palette.text }]}>{guests} pessoas</Text>
                <Pressable
                  onPress={() => setGuests((g) => Math.min(selectedChef.maxGuests, g + 1))}
                  style={[styles.stepperBtn, { borderColor: palette.borderStrong }]}
                  accessibilityLabel="Aumentar convidados"
                >
                  <Ionicons name="add" size={18} color={palette.text} />
                </Pressable>
              </View>

              <View style={[styles.estimateBox, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}>
                <SemanticIcon name="pagamentos" size={18} color={palette.primary} />
                <Text style={[styles.hint, { color: palette.textSecondary, flex: 1 }]}>
                  Estimativa demonstrativa: {formatBRL(selectedChef.startingPrice * guests)} para {guests}{' '}
                  convidados. Valores finais são validados no fluxo de contratação.
                </Text>
              </View>

              {requestState === 'idle' ? (
                <View style={styles.wrapRow}>
                  <Button label="Solicitar agora" icon="flash-outline" onPress={startRequest} />
                  <Button label="Forçar recusa (Demo)" variant="outline" onPress={forceDecline} />
                </View>
              ) : null}

              {requestState === 'searching' ? (
                <View style={[styles.requestBox, { backgroundColor: palette.infoSoft, borderColor: palette.info }]}>
                  <Ionicons name="time-outline" size={22} color={palette.info} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.requestTitle, { color: palette.info }]}>
                      Aguardando aceite de {selectedChef.name}...
                    </Text>
                    <Text style={[styles.hint, { color: palette.textSecondary }]}>
                      Expira em {countdown}s. Em produção, a solicitação seria enviada apenas ao
                      profissional selecionado.
                    </Text>
                  </View>
                  <Button label="Simular expiração" variant="outline" size="sm" onPress={() => setRequestState('expired')} />
                </View>
              ) : null}

              {requestState === 'accepted' ? (
                <View style={[styles.requestBox, { backgroundColor: palette.successSoft, borderColor: palette.success }]}>
                  <Ionicons name="checkmark-circle" size={24} color={palette.success} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.requestTitle, { color: palette.success }]}>Aceite demonstrativo!</Text>
                    <Text style={[styles.hint, { color: palette.textSecondary }]}>
                      {selectedChef.name} aceitou atender em aproximadamente {etaMinutes} minutos. Continue
                      no fluxo padrão para revisar agenda, endereço e pagamento simulado.
                    </Text>
                  </View>
                </View>
              ) : null}

              {requestState === 'declined' || requestState === 'expired' ? (
                <ErrorBanner
                  title={requestState === 'declined' ? 'Recusa simulada' : 'Solicitação expirada'}
                  message="Profissionais alternativos estão disponíveis abaixo. Nenhum valor foi cobrado."
                  tone="warning"
                />
              ) : null}

              {requestState === 'accepted' ? (
                <View style={styles.wrapRow}>
                  <Button
                    label="Continuar contratação"
                    iconRight="arrow-forward"
                    onPress={() =>
                      router.push({
                        pathname: '/booking/new',
                        params: {
                          chefId: selectedChef.id,
                          date: selectedChef.availableDates[0],
                        },
                      })
                    }
                  />
                  <Button label="Nova solicitação" variant="outline" onPress={reset} />
                </View>
              ) : null}

              {requestState === 'declined' || requestState === 'expired' ? (
                <View style={{ gap: 10 }}>
                  <Text style={[styles.label, { color: palette.text }]}>Alternativas disponíveis</Text>
                  {alternatives.map((chef) => (
                    <ChefQuickCard
                      key={chef.id}
                      chef={chef}
                      compact
                      selected={false}
                      onSelect={() => {
                        setSelectedChefId(chef.id);
                        reset();
                      }}
                    />
                  ))}
                </View>
              ) : null}
            </SectionCard>
          </View>
        ) : null}

        <View style={{ marginTop: 16 }}>
          <SectionCard title="Como funciona a contratação imediata" icon="seguranca_alimentar" tone="secondary">
            <Text style={[styles.hint, { color: palette.textSecondary }]}>
              1. Você escolhe um profissional disponível agora. 2. A solicitação é enviada com prazo
              de expiração. 3. Aceite, recusa ou expiração são registrados na demonstração. 4. A
              contratação só avança pelo fluxo validado de agenda, restrições alimentares e pagamento
              simulado.
            </Text>
            <Text style={[styles.hint, { color: palette.textMuted }]}>
              Datas disponíveis do profissional selecionado:{' '}
              {selectedChef?.availableDates.slice(0, 3).map(formatDateBR).join(' · ') || '—'}
            </Text>
          </SectionCard>
        </View>
      </ScreenScroll>
    </View>
  );
}

function ChefQuickCard({
  chef,
  selected,
  compact,
  onSelect,
}: {
  chef: Chef;
  selected: boolean;
  compact?: boolean;
  onSelect: () => void;
}) {
  const { palette } = useDuChef();
  return (
    <Pressable
      onPress={onSelect}
      style={[
        styles.quickCard,
        {
          backgroundColor: selected ? palette.primarySoft : palette.surface,
          borderColor: selected ? palette.primary : palette.border,
          flexDirection: compact ? 'row' : 'column',
          alignItems: compact ? 'center' : 'flex-start',
        },
      ]}
    >
      <CleanImage uri={chef.avatar} style={compact ? styles.quickAvatar : styles.quickCover} />
      <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
        <Text style={[styles.chefName, { color: palette.text }]} numberOfLines={1}>
          {chef.name}
        </Text>
        <Text style={[styles.hint, { color: palette.textSecondary }]} numberOfLines={1}>
          {chef.specialty}
        </Text>
        <Text style={[styles.hint, { color: palette.textMuted }]} numberOfLines={1}>
          {chef.distanceKm} km · {formatBRL(chef.startingPrice)}/pessoa
        </Text>
      </View>
      {selected ? <Ionicons name="checkmark-circle" size={20} color={palette.primary} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chefSummary: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 54, height: 54, borderRadius: 27 },
  chefName: { fontFamily: Fonts.bold, fontSize: 15.5 },
  hint: { fontFamily: Fonts.regular, fontSize: 12.5, lineHeight: 18 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  label: { fontFamily: Fonts.semiBold, fontSize: 13.5 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  stepperBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: { fontFamily: Fonts.bold, fontSize: 17 },
  estimateBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  requestBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  requestTitle: { fontFamily: Fonts.bold, fontSize: 14 },
  quickCard: {
    borderRadius: Radii.md,
    borderWidth: 1,
    padding: 10,
    gap: 8,
    minHeight: 78,
  },
  quickAvatar: { width: 46, height: 46, borderRadius: 23 },
  quickCover: { width: '100%', height: 92, borderRadius: 10 },
});
