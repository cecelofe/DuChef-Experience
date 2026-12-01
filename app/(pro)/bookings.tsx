import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Chip,
  DuBadge,
  DuButton,
  DuCard,
  EmptyState,
  SectionHeader,
} from '@/src/components/ui/Primitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';

const DECEMBER_DATES = [
  '2026-12-04',
  '2026-12-05',
  '2026-12-06',
  '2026-12-07',
  '2026-12-08',
  '2026-12-10',
  '2026-12-11',
  '2026-12-12',
  '2026-12-13',
  '2026-12-15',
  '2026-12-18',
  '2026-12-19',
  '2026-12-20',
  '2026-12-22',
];

export default function ProBookingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    palette,
    chefs,
    bookings,
    proSettings,
    toggleChefDateAvailability,
    updateBookingStatus,
    conversations,
  } = useDuChef();

  const chef = chefs.find((c) => c.id === proSettings.activeChefId) ?? chefs[0];
  const [filter, setFilter] = useState<'ativos' | 'propostas' | 'historico'>('ativos');

  const myBookings = useMemo(
    () => bookings.filter((b) => b.chefId === chef.id),
    [bookings, chef.id]
  );

  const visibleBookings = useMemo(() => {
    if (filter === 'propostas') return myBookings.filter((b) => b.status === 'solicitado');
    if (filter === 'historico')
      return myBookings.filter((b) => b.status === 'concluido' || b.status === 'cancelado');
    return myBookings.filter(
      (b) => b.status !== 'concluido' && b.status !== 'cancelado'
    );
  }, [myBookings, filter]);

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 12, 20), paddingBottom: 36 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <Text style={[styles.pageTitle, { color: palette.text }]}>Agenda & Reservas</Text>

          {/* Interactive Availability Calendar */}
          <DuCard style={{ gap: 12 }}>
            <SectionHeader
              title="Calendário de disponibilidade"
              subtitle="Toque nas datas para abrir ou bloquear na sua agenda pública"
            />
            <View style={styles.calendarGrid}>
              {DECEMBER_DATES.map((iso) => {
                const open = chef.availableDates.includes(iso);
                return (
                  <Pressable
                    key={iso}
                    onPress={() => toggleChefDateAvailability(chef.id, iso)}
                    style={[
                      styles.calCell,
                      {
                        backgroundColor: open ? palette.forest : palette.surfaceMuted,
                        borderColor: open ? palette.champagne : palette.border,
                      },
                    ]}
                  >
                    <Text style={[styles.calMonth, { color: open ? '#C9A66B' : palette.textMuted }]}>
                      Dez
                    </Text>
                    <Text style={[styles.calDay, { color: open ? '#FAF8F4' : palette.textMuted }]}>
                      {iso.slice(8, 10)}
                    </Text>
                    <Text style={[styles.calState, { color: open ? '#FAF8F4' : palette.textMuted }]}>
                      {open ? 'Livre' : 'Bloq.'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </DuCard>

          {/* Filter Tabs */}
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Chip
              label="Reservas ativas"
              selected={filter === 'ativos'}
              onPress={() => setFilter('ativos')}
            />
            <Chip
              label="Propostas pendentes"
              selected={filter === 'propostas'}
              onPress={() => setFilter('propostas')}
            />
            <Chip
              label="Histórico de serviços"
              selected={filter === 'historico'}
              onPress={() => setFilter('historico')}
            />
          </View>

          {visibleBookings.length === 0 ? (
            <EmptyState
              icon="calendar-outline"
              title="Nenhum item nesta visão"
              description="Alterne o filtro acima para ver todas as suas reservas e histórico."
            />
          ) : (
            visibleBookings.map((bk) => {
              const conv = conversations.find((c) => c.chefId === chef.id);
              return (
                <DuCard key={bk.id} style={{ gap: 10 }}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.code, { color: palette.textMuted }]}>{bk.code}</Text>
                    <DuBadge
                      label={bk.status.replace('_', ' ').toUpperCase()}
                      tone={
                        bk.status === 'concluido'
                          ? 'success'
                          : bk.status === 'cancelado'
                            ? 'danger'
                            : 'gold'
                      }
                    />
                  </View>
                  <Text style={[styles.title, { color: palette.text }]}>
                    {bk.clientName} · {bk.menuTitle}
                  </Text>
                  <Text style={[styles.sub, { color: palette.textSecondary }]}>
                    {formatDateBR(bk.date)} às {bk.time} · {bk.guests} convidados ·{' '}
                    {formatBRL(bk.totalPrice)}
                  </Text>
                  <Text style={[styles.sub, { color: palette.textMuted }]}>
                    Endereço: {bk.address}
                  </Text>
                  {bk.dietaryNotes ? (
                    <Text style={[styles.sub, { color: palette.champagneDark }]}>
                      Notas: {bk.dietaryNotes}
                    </Text>
                  ) : null}

                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                    {bk.status === 'solicitado' ? (
                      <>
                        <DuButton
                          label="Aceitar"
                          size="sm"
                          onPress={() => updateBookingStatus(bk.id, 'confirmado')}
                        />
                        <DuButton
                          label="Recusar"
                          variant="outline"
                          size="sm"
                          onPress={() => updateBookingStatus(bk.id, 'cancelado')}
                        />
                      </>
                    ) : null}
                    {bk.status === 'confirmado' ? (
                      <DuButton
                        label="Iniciar preparo"
                        size="sm"
                        variant="gold"
                        onPress={() => updateBookingStatus(bk.id, 'preparo')}
                      />
                    ) : null}
                    {bk.status === 'preparo' ? (
                      <DuButton
                        label="Concluir evento"
                        size="sm"
                        onPress={() => updateBookingStatus(bk.id, 'concluido')}
                      />
                    ) : null}
                    {conv ? (
                      <DuButton
                        label="Conversar"
                        variant="outline"
                        size="sm"
                        icon="chatbubble-outline"
                        onPress={() => router.push(`/chat/${conv.id}`)}
                      />
                    ) : null}
                  </View>
                </DuCard>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 16, alignItems: 'center' },
  container: { width: '100%', maxWidth: 920, gap: 16 },
  pageTitle: { fontFamily: Fonts.displayBold, fontSize: 25 },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  calCell: { width: 64, paddingVertical: 10, borderRadius: Radii.md, borderWidth: 1, alignItems: 'center', gap: 2 },
  calMonth: { fontFamily: Fonts.sansMedium, fontSize: 10.5 },
  calDay: { fontFamily: Fonts.displayBold, fontSize: 18 },
  calState: { fontFamily: Fonts.sansSemiBold, fontSize: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { fontFamily: Fonts.sansSemiBold, fontSize: 12 },
  title: { fontFamily: Fonts.displayBold, fontSize: 17 },
  sub: { fontFamily: Fonts.sans, fontSize: 13, lineHeight: 19 },
});
