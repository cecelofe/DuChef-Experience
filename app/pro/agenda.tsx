import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  Chip,
  Divider,
  EmptyState,
  SectionTitle,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';

const DEC_DATES = [
  '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08',
  '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14',
  '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21',
];

export default function ProAgendaScreen() {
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
  const [filter, setFilter] = useState<'proximas' | 'clientes'>('proximas');

  const myBookings = useMemo(
    () => bookings.filter((b) => b.chefId === chef.id),
    [bookings, chef.id]
  );
  const upcoming = myBookings.filter((b) => b.status !== 'concluido' && b.status !== 'cancelado');
  const history = myBookings.filter((b) => b.status === 'concluido' || b.status === 'cancelado');
  const clientSummaries = useMemo(() => {
    const grouped = new Map<string, { name: string; count: number; total: number }>();
    for (const bk of myBookings) {
      const prev = grouped.get(bk.clientName) ?? { name: bk.clientName, count: 0, total: 0 };
      prev.count += 1;
      prev.total += bk.totalPrice;
      grouped.set(bk.clientName, prev);
    }
    return Array.from(grouped.values());
  }, [myBookings]);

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
          <Text style={[styles.title, { color: palette.text }]}>Agenda & Disponibilidade</Text>

          {/* Interactive Calendar */}
          <View style={{ gap: 10 }}>
            <SectionTitle
              title="Datas disponíveis"
              subtitle="Toque para abrir ou bloquear na vitrine"
            />
            <View style={styles.calGrid}>
              {DEC_DATES.map((iso) => {
                const open = chef.availableDates.includes(iso);
                return (
                  <Pressable
                    key={iso}
                    onPress={() => toggleChefDateAvailability(chef.id, iso)}
                    style={[
                      styles.calCell,
                      {
                        backgroundColor: open ? palette.primarySoft : palette.surfaceSecondary,
                        borderColor: open ? palette.primary : palette.border,
                      },
                    ]}
                  >
                    <Text style={[styles.calLabel, { color: open ? palette.primary : palette.textMuted }]}>
                      Dez
                    </Text>
                    <Text style={[styles.calDay, { color: palette.text }]}>{iso.slice(8, 10)}</Text>
                    <Text style={[styles.calLabel, { color: open ? palette.primary : palette.textMuted }]}>
                      {open ? 'Livre' : 'Bloq.'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Divider />

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip
              label={`Próximas reservas (${upcoming.length})`}
              selected={filter === 'proximas'}
              onPress={() => setFilter('proximas')}
            />
            <Chip
              label={`Histórico de clientes (${history.length})`}
              selected={filter === 'clientes'}
              onPress={() => setFilter('clientes')}
            />
          </View>

          {filter === 'clientes' && clientSummaries.length > 0 ? (
            <View style={{ gap: 8 }}>
              <SectionTitle title="Resumo por cliente" subtitle={`${clientSummaries.length} clientes atendidos`} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                {clientSummaries.map((c) => (
                  <View
                    key={c.name}
                    style={[styles.card, { minWidth: 190, backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}
                  >
                    <Text style={[styles.cardTitle, { color: palette.text, fontSize: 15 }]}>{c.name}</Text>
                    <Text style={[styles.sub, { color: palette.textSecondary, fontSize: 13 }]}>
                      {c.count} {c.count === 1 ? 'reserva' : 'reservas'} · {formatBRL(c.total)}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {(filter === 'proximas' ? upcoming : history).length === 0 ? (
            <EmptyState
              icon="calendar-outline"
              title="Nenhum registro nesta aba"
              description="As reservas aparecerão aqui conforme forem movimentadas."
            />
          ) : (
            (filter === 'proximas' ? upcoming : history).map((bk) => {
              const conv = conversations.find((c) => c.chefId === chef.id);
              return (
                <View
                  key={bk.id}
                  style={[
                    styles.card,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.code, { color: palette.textMuted }]}>{bk.code}</Text>
                    <StatusPill label={bk.status} tone="primary" />
                  </View>
                  <Text style={[styles.cardTitle, { color: palette.text }]}>
                    {bk.clientName} · {bk.menuTitle}
                  </Text>
                  <Text style={[styles.sub, { color: palette.textSecondary }]}>
                    {formatDateBR(bk.date)} às {bk.time} · {bk.guests} pessoas · {formatBRL(bk.totalPrice)}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                    {bk.status === 'confirmado' ? (
                      <Button
                        label="Iniciar preparo"
                        size="sm"
                        onPress={() => updateBookingStatus(bk.id, 'preparo')}
                      />
                    ) : null}
                    {bk.status === 'preparo' ? (
                      <Button
                        label="Concluir"
                        size="sm"
                        onPress={() => updateBookingStatus(bk.id, 'concluido')}
                      />
                    ) : null}
                    {conv ? (
                      <Button
                        label="Mensagem"
                        variant="outline"
                        size="sm"
                        onPress={() => router.push(`/chat/${conv.id}`)}
                      />
                    ) : null}
                  </View>
                </View>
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
  scroll: { paddingHorizontal: 18, alignItems: 'center' },
  container: { width: '100%', maxWidth: 820, gap: 18 },
  title: { fontFamily: Fonts.bold, fontSize: 25 },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  calCell: { width: 64, paddingVertical: 10, borderRadius: Radii.md, borderWidth: 1, alignItems: 'center', gap: 2 },
  calLabel: { fontFamily: Fonts.medium, fontSize: 12 },
  calDay: { fontFamily: Fonts.bold, fontSize: 18 },
  card: { borderRadius: Radii.lg, borderWidth: 1, padding: 15, gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { fontFamily: Fonts.semiBold, fontSize: 13 },
  cardTitle: { fontFamily: Fonts.bold, fontSize: 16 },
  sub: { fontFamily: Fonts.regular, fontSize: 14 },
});
