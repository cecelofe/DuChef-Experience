import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChefCard } from '@/src/components/ui/ChefCard';
import {
  Chip,
  DuBadge,
  DuButton,
  DuCard,
  EmptyState,
  SectionHeader,
} from '@/src/components/ui/Primitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR } from '@/src/theme/tokens';

const STATUS_LABELS: Record<string, { label: string; tone: 'gold' | 'success' | 'info' | 'danger' | 'muted' }> = {
  solicitado: { label: 'Solicitado', tone: 'gold' },
  confirmado: { label: 'Confirmado', tone: 'info' },
  preparo: { label: 'Em preparo', tone: 'info' },
  a_caminho: { label: 'Chef a caminho', tone: 'gold' },
  em_andamento: { label: 'Em andamento', tone: 'success' },
  concluido: { label: 'Concluído', tone: 'success' },
  cancelado: { label: 'Cancelado', tone: 'danger' },
};

export default function ClientProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    palette,
    themeMode,
    toggleTheme,
    userProfile,
    updateUserProfile,
    chefs,
    categories,
    favoriteChefIds,
    bookings,
    notifications,
    markAllNotificationsRead,
    setRole,
    resetDemoData,
  } = useDuChef();

  const [tab, setTab] = useState<'reservas' | 'favoritos' | 'preferencias' | 'notificacoes'>('reservas');

  const myBookings = bookings.filter((b) => b.clientName === userProfile.name);
  const favChefs = chefs.filter((c) => favoriteChefIds.includes(c.id));
  const clientNotifs = notifications.filter((n) => n.audience === 'client' || n.audience === 'all');

  const togglePref = (catId: string) => {
    const exists = userProfile.preferences.includes(catId);
    updateUserProfile({
      preferences: exists
        ? userProfile.preferences.filter((id) => id !== catId)
        : [...userProfile.preferences, catId],
    });
  };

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
          {/* User Header Card */}
          <DuCard style={styles.userCard}>
            <View style={styles.userTop}>
              <View style={[styles.avatarCircle, { backgroundColor: palette.forest }]}>
                <Text style={styles.avatarInitials}>
                  {userProfile.name
                    .split(' ')
                    .slice(0, 2)
                    .map((p) => p[0])
                    .join('')}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <DuBadge label="Cliente Private · Demo" tone="gold" />
                <Text style={[styles.userName, { color: palette.text }]}>{userProfile.name}</Text>
                <Text style={[styles.userMeta, { color: palette.textMuted }]}>
                  {userProfile.neighborhood}, {userProfile.city}
                </Text>
              </View>
            </View>

            <View style={[styles.statsRow, { borderTopColor: palette.border }]}>
              <View style={styles.statItem}>
                <Text style={[styles.statVal, { color: palette.text }]}>{myBookings.length}</Text>
                <Text style={[styles.statLbl, { color: palette.textMuted }]}>Reservas</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statVal, { color: palette.text }]}>{favChefs.length}</Text>
                <Text style={[styles.statLbl, { color: palette.textMuted }]}>Favoritos</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statVal, { color: palette.text }]}>
                  {userProfile.preferences.length}
                </Text>
                <Text style={[styles.statLbl, { color: palette.textMuted }]}>Preferências</Text>
              </View>
            </View>
          </DuCard>

          {/* Sub-navigation Tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {[
              { id: 'reservas', label: `Minhas reservas (${myBookings.length})`, icon: 'calendar-outline' },
              { id: 'favoritos', label: `Favoritos (${favChefs.length})`, icon: 'heart-outline' },
              { id: 'notificacoes', label: `Notificações (${clientNotifs.length})`, icon: 'notifications-outline' },
              { id: 'preferencias', label: 'Preferências', icon: 'restaurant-outline' },
            ].map((item) => (
              <Chip
                key={item.id}
                label={item.label}
                icon={item.icon as keyof typeof Ionicons.glyphMap}
                selected={tab === item.id}
                onPress={() => setTab(item.id as typeof tab)}
              />
            ))}
          </ScrollView>

          {tab === 'reservas' ? (
            <View style={{ gap: 12 }}>
              <SectionHeader
                title="Contratações simuladas"
                subtitle="Acompanhe o status ao vivo ou avalie experiências concluídas"
              />
              {myBookings.length === 0 ? (
                <EmptyState
                  icon="calendar-outline"
                  title="Nenhuma reserva ainda"
                  description="Escolha um chef no catálogo ou peça sugestões à DuChef AI."
                  actionLabel="Explorar chefs"
                  onAction={() => router.push('/(client)/explore')}
                />
              ) : (
                myBookings.map((bk) => {
                  const chef = chefs.find((c) => c.id === bk.chefId);
                  const st = STATUS_LABELS[bk.status] ?? { label: bk.status, tone: 'muted' as const };
                  return (
                    <Pressable key={bk.id} onPress={() => router.push(`/booking/${bk.id}`)}>
                      <DuCard style={{ gap: 8 }}>
                        <View style={styles.rowBetween}>
                          <Text style={[styles.bkCode, { color: palette.textMuted }]}>{bk.code}</Text>
                          <DuBadge label={st.label} tone={st.tone} />
                        </View>
                        <Text style={[styles.bkTitle, { color: palette.text }]}>{bk.menuTitle}</Text>
                        <Text style={[styles.bkSub, { color: palette.textSecondary }]}>
                          {chef?.name ?? 'Chef DuChef'} · {formatDateBR(bk.date)} às {bk.time} ·{' '}
                          {bk.guests} convidados
                        </Text>
                        <View style={[styles.rowBetween, { marginTop: 4 }]}>
                          <Text style={[styles.bkPrice, { color: palette.forest }]}>
                            {formatBRL(bk.totalPrice)}
                          </Text>
                          <Text style={[styles.bkLink, { color: palette.champagneDark }]}>
                            {bk.status === 'concluido' && !bk.reviewed
                              ? 'Avaliar profissional →'
                              : 'Ver detalhes →'}
                          </Text>
                        </View>
                      </DuCard>
                    </Pressable>
                  );
                })
              )}
            </View>
          ) : null}

          {tab === 'favoritos' ? (
            <View style={{ gap: 14 }}>
              <SectionHeader title="Chefs favoritos" subtitle="Salvos localmente no seu aparelho" />
              {favChefs.length === 0 ? (
                <EmptyState
                  icon="heart-outline"
                  title="Sua lista de favoritos está vazia"
                  description="Toque no coração em qualquer chef para salvar para sua próxima ocasião."
                  actionLabel="Descobrir chefs"
                  onAction={() => router.push('/(client)/explore')}
                />
              ) : (
                favChefs.map((chef) => (
                  <ChefCard
                    key={chef.id}
                    chef={chef}
                    onPress={() => router.push(`/chef/${chef.id}`)}
                  />
                ))
              )}
            </View>
          ) : null}

          {tab === 'notificacoes' ? (
            <View style={{ gap: 10 }}>
              <SectionHeader
                title="Notificações"
                actionLabel="Marcar lidas"
                onAction={markAllNotificationsRead}
              />
              {clientNotifs.map((n) => (
                <Pressable
                  key={n.id}
                  onPress={() => {
                    if (n.route) router.push(n.route as never);
                  }}
                >
                  <DuCard
                    style={{
                      gap: 4,
                      borderColor: n.read ? palette.border : palette.champagne,
                    }}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={[styles.notifTitle, { color: palette.text }]}>{n.title}</Text>
                      <Text style={[styles.notifTime, { color: palette.textMuted }]}>{n.time}</Text>
                    </View>
                    <Text style={[styles.notifBody, { color: palette.textSecondary }]}>{n.body}</Text>
                  </DuCard>
                </Pressable>
              ))}
            </View>
          ) : null}

          {tab === 'preferencias' ? (
            <DuCard style={{ gap: 12 }}>
              <Text style={[styles.prefHeading, { color: palette.text }]}>
                Preferências gastronômicas
              </Text>
              <Text style={[styles.userMeta, { color: palette.textSecondary }]}>
                Personaliza as sugestões exibidas na sua página inicial.
              </Text>
              <View style={styles.chipsWrap}>
                {categories.map((cat) => (
                  <Chip
                    key={cat.id}
                    label={cat.name}
                    selected={userProfile.preferences.includes(cat.id)}
                    onPress={() => togglePref(cat.id)}
                  />
                ))}
              </View>
            </DuCard>
          ) : null}

          {/* Settings & Demo Switcher */}
          <DuCard style={{ gap: 14 }}>
            <Text style={[styles.prefHeading, { color: palette.text }]}>
              Aparência & Controle de Demonstração
            </Text>

            <View style={styles.rowBetween}>
              <View>
                <Text style={[styles.settingTitle, { color: palette.text }]}>Modo escuro</Text>
                <Text style={[styles.settingSub, { color: palette.textMuted }]}>
                  Alterna entre branco marfim e preto sofisticado
                </Text>
              </View>
              <Switch
                value={themeMode === 'dark'}
                onValueChange={toggleTheme}
                trackColor={{ false: palette.borderStrong, true: palette.champagne }}
                thumbColor={themeMode === 'dark' ? '#0F2E24' : '#FFFFFF'}
              />
            </View>

            <View style={[styles.divider, { backgroundColor: palette.border }]} />

            <View style={{ gap: 8 }}>
              <DuButton
                label="Alternar para Área do Chef (DuChef Pro)"
                variant="gold"
                icon="flame-outline"
                onPress={() => {
                  setRole('pro');
                  router.push('/(pro)');
                }}
                fullWidth
              />
              <DuButton
                label="Abrir Painel Administrativo"
                variant="outline"
                icon="grid-outline"
                onPress={() => {
                  setRole('admin');
                  router.push('/admin');
                }}
                fullWidth
              />
              <DuButton
                label="Refazer Onboarding completo"
                variant="outline"
                icon="compass-outline"
                onPress={() => router.push('/onboarding')}
                fullWidth
              />
              <DuButton
                label="Tela inicial de demonstração"
                variant="ghost"
                icon="swap-horizontal-outline"
                onPress={() => router.push('/')}
                fullWidth
              />
              <DuButton
                label="Restaurar dados da demonstração"
                variant="danger"
                size="sm"
                icon="refresh-outline"
                onPress={() => resetDemoData()}
                fullWidth
              />
            </View>
          </DuCard>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 16, alignItems: 'center' },
  container: { width: '100%', maxWidth: 820, gap: 18 },
  userCard: { gap: 14 },
  userTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#C9A66B',
  },
  avatarInitials: {
    color: '#FAF8F4',
    fontFamily: Fonts.displayBold,
    fontSize: 22,
  },
  userName: { fontFamily: Fonts.displayBold, fontSize: 22, marginTop: 4 },
  userMeta: { fontFamily: Fonts.sans, fontSize: 13 },
  statsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 12,
    justifyContent: 'space-around',
  },
  statItem: { alignItems: 'center' },
  statVal: { fontFamily: Fonts.displayBold, fontSize: 20 },
  statLbl: { fontFamily: Fonts.sans, fontSize: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  bkCode: { fontFamily: Fonts.sansSemiBold, fontSize: 11.5 },
  bkTitle: { fontFamily: Fonts.displayBold, fontSize: 17 },
  bkSub: { fontFamily: Fonts.sans, fontSize: 13 },
  bkPrice: { fontFamily: Fonts.sansBold, fontSize: 16 },
  bkLink: { fontFamily: Fonts.sansSemiBold, fontSize: 13 },
  notifTitle: { fontFamily: Fonts.sansSemiBold, fontSize: 14, flex: 1 },
  notifTime: { fontFamily: Fonts.sans, fontSize: 11.5 },
  notifBody: { fontFamily: Fonts.sans, fontSize: 13, lineHeight: 19 },
  prefHeading: { fontFamily: Fonts.displayBold, fontSize: 18 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  settingTitle: { fontFamily: Fonts.sansSemiBold, fontSize: 14.5 },
  settingSub: { fontFamily: Fonts.sans, fontSize: 12, marginTop: 2 },
  divider: { height: 1, width: '100%' },
});
