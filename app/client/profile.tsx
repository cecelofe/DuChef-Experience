import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CleanChefCard } from '@/src/components/ui/CleanChefCard';
import { Button, Chip, Divider, EmptyState, SectionTitle } from '@/src/components/ui/CleanPrimitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, Radii } from '@/src/theme/tokens';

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
    favoriteAddresses,
    bookings,
    proposals,
    recurringPlans,
    supportTickets,
    safetyIncidents,
    notificationPrefs,
    consents,
    notifications,
    markAllNotificationsRead,
    addFavoriteAddress,
    removeFavoriteAddress,
    updateNotificationPrefs,
    recordConsent,
    anonymizeAccountDemo,
    setRole,
    resetDemoData,
  } = useDuChef();

  const [showFavs, setShowFavs] = useState(false);
  const [showAddresses, setShowAddresses] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newAddr, setNewAddr] = useState('');
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [exportModal, setExportModal] = useState(false);

  const exportJson = useMemo(() => {
    const activeName = userProfile.name;
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        disclaimer:
          'Exportação demonstrativa local (LGPD). Operação comercial requer política jurídica formal e backend seguro.',
        profile: userProfile,
        favoriteAddresses,
        consents,
        myBookings: bookings.filter((b) => b.clientName === activeName),
        myProposals: proposals.filter((p) => p.clientName === activeName),
        myRecurringPlans: recurringPlans.filter((r) => r.clientName === activeName),
        mySupportTickets: supportTickets.filter((t) => t.requester === activeName),
        mySafetyIncidents: safetyIncidents.filter((i) => i.reporterName === activeName),
      },
      null,
      2
    );
  }, [
    userProfile,
    favoriteAddresses,
    consents,
    bookings,
    proposals,
    recurringPlans,
    supportTickets,
    safetyIncidents,
  ]);

  const favChefs = chefs.filter((c) => favoriteChefIds.includes(c.id));
  const clientNotifs = notifications.filter((n) => n.audience === 'client' || n.audience === 'all');

  const togglePref = (catId: string) => {
    const has = userProfile.preferences.includes(catId);
    updateUserProfile({
      preferences: has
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
          {/* User Header */}
          <View style={styles.userRow}>
            <View style={[styles.avatar, { backgroundColor: palette.primarySoft }]}>
              <Text style={[styles.initials, { color: palette.primary }]}>
                {userProfile.name
                  .split(' ')
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join('')}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: palette.text }]}>{userProfile.name}</Text>
              <Text style={[styles.sub, { color: palette.textSecondary }]}>
                {userProfile.neighborhood}, {userProfile.city}
              </Text>
              <Text style={[styles.sub, { color: palette.textMuted }]}>{userProfile.email}</Text>
            </View>
          </View>

          <Divider />

          {/* Favorites Collapsible */}
          <View style={{ gap: 12 }}>
            <SectionTitle
              title={`Favoritos (${favChefs.length})`}
              actionLabel={showFavs ? 'Ocultar' : 'Ver todos'}
              onAction={() => setShowFavs((v) => !v)}
            />
            {showFavs ? (
              favChefs.length === 0 ? (
                <EmptyState
                  icon="heart-outline"
                  title="Sem favoritos salvos"
                  description="Toque no coração em qualquer chef para salvar aqui."
                />
              ) : (
                <View style={{ gap: 16 }}>
                  {favChefs.map((chef) => (
                    <CleanChefCard
                      key={chef.id}
                      chef={chef}
                      onPress={() => router.push(`/chef/${chef.id}`)}
                    />
                  ))}
                </View>
              )
            ) : null}
          </View>

          <Divider />

          {/* Preferences */}
          <View style={{ gap: 10 }}>
            <SectionTitle title="Preferências gastronômicas" />
            <View style={styles.chipsWrap}>
              {categories.filter((c) => c.homePrimary).map((cat) => (
                <Chip
                  key={cat.id}
                  label={cat.name}
                  selected={userProfile.preferences.includes(cat.id)}
                  onPress={() => togglePref(cat.id)}
                />
              ))}
            </View>
          </View>

          <Divider />

          {/* Notifications */}
          <View style={{ gap: 10 }}>
            <SectionTitle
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
                style={[
                  styles.notifRow,
                  {
                    backgroundColor: n.read ? palette.surfaceSecondary : palette.primarySoft,
                    borderColor: n.read ? palette.border : palette.primary,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.notifTitle, { color: palette.text }]}>{n.title}</Text>
                  <Text style={[styles.sub, { color: palette.textSecondary }]}>{n.body}</Text>
                </View>
                <Text style={[styles.time, { color: palette.textMuted }]}>{n.time}</Text>
              </Pressable>
            ))}
          </View>

          <Divider />

          {/* Endereços Favoritos */}
          <View style={{ gap: 10 }}>
            <SectionTitle
              title={`Endereços salvos (${favoriteAddresses.length})`}
              actionLabel={showAddresses ? 'Ocultar' : 'Gerenciar'}
              onAction={() => setShowAddresses((v) => !v)}
            />
            {showAddresses ? (
              <View style={{ gap: 10 }}>
                {favoriteAddresses.map((addr) => (
                  <View
                    key={addr.id}
                    style={[styles.notifRow, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.notifTitle, { color: palette.text }]}>{addr.label}</Text>
                      <Text style={[styles.sub, { color: palette.textSecondary }]}>
                        {addr.street} · {addr.neighborhood}, {addr.city}
                      </Text>
                    </View>
                    <Button
                      label="Remover"
                      size="sm"
                      variant="outline"
                      onPress={() => removeFavoriteAddress(addr.id)}
                    />
                  </View>
                ))}
                <TextInput
                  value={newLabel}
                  onChangeText={setNewLabel}
                  placeholder="Rótulo (ex: Casa de Praia)"
                  placeholderTextColor={palette.textMuted}
                  style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
                />
                <TextInput
                  value={newAddr}
                  onChangeText={setNewAddr}
                  placeholder="Rua, número · Bairro · Cidade"
                  placeholderTextColor={palette.textMuted}
                  style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
                />
                <Button
                  label="Salvar endereço"
                  size="sm"
                  onPress={() => {
                    if (newLabel.trim() && newAddr.trim().length >= 6) {
                      addFavoriteAddress({
                        label: newLabel.trim(),
                        street: newAddr.trim(),
                        neighborhood: userProfile.neighborhood,
                        city: userProfile.city,
                      });
                      setNewLabel('');
                      setNewAddr('');
                    }
                  }}
                />
              </View>
            ) : null}
          </View>

          <Divider />

          {/* Preferências de notificação */}
          <View style={{ gap: 12 }}>
            <SectionTitle title="Preferências de notificação" />
            {(
              [
                { key: 'bookings' as const, label: 'Status de reservas e solicitações' },
                { key: 'liveTracking' as const, label: 'DuChef Live (chegada e entregas)' },
                { key: 'proposals' as const, label: 'Propostas comerciais e orçamentos' },
                { key: 'delays' as const, label: 'Alertas de atraso ou ajuste logístico' },
              ] as const
            ).map((pref) => (
              <View key={pref.key} style={styles.rowBetween}>
                <Text style={[styles.sub, { color: palette.text, flex: 1 }]}>{pref.label}</Text>
                <Switch
                  value={notificationPrefs[pref.key]}
                  onValueChange={(v) => updateNotificationPrefs({ [pref.key]: v })}
                  trackColor={{ false: palette.borderStrong, true: palette.primary }}
                />
              </View>
            ))}
          </View>

          <Divider />

          {/* Privacidade & LGPD */}
          <View style={{ gap: 10 }}>
            <SectionTitle
              title="Privacidade & LGPD (Demo)"
              actionLabel={showPrivacy ? 'Ocultar' : 'Configurar'}
              onAction={() => setShowPrivacy((v) => !v)}
            />
            {showPrivacy ? (
              <View style={{ gap: 10 }}>
                {consents.map((c) => {
                  const CONSENT_LABEL: Record<string, string> = {
                    termos_uso: 'Termos de uso (Demo)',
                    politica_privacidade: 'Política de privacidade e LGPD',
                    localizacao_foreground: 'Localização em primeiro plano (DuChef Live)',
                    notificacoes: 'Notificações operacionais',
                  };
                  return (
                    <View key={c.key} style={styles.rowBetween}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.notifTitle, { color: palette.text }]}>
                          {CONSENT_LABEL[c.key] ?? c.key}
                        </Text>
                        <Text style={[styles.time, { color: palette.textMuted }]}>Versão {c.version}</Text>
                      </View>
                      <Switch
                        value={c.granted}
                        onValueChange={(val) => recordConsent(c.key, val)}
                        trackColor={{ false: palette.borderStrong, true: palette.primary }}
                      />
                    </View>
                  );
                })}
                <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                  <Button
                    label="Exportar meus dados (JSON)"
                    size="sm"
                    variant="outline"
                    icon="download-outline"
                    onPress={() => setExportModal(true)}
                  />
                  <Button
                    label="Anonimizar conta (Demo)"
                    size="sm"
                    variant="danger"
                    onPress={anonymizeAccountDemo}
                  />
                </View>
              </View>
            ) : null}
          </View>

          <Divider />

          {/* Settings & Demo Controls */}
          <View style={{ gap: 14 }}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={[styles.settingTitle, { color: palette.text }]}>Modo escuro</Text>
                <Text style={[styles.sub, { color: palette.textMuted }]}>
                  Alterna entre tema claro e escuro
                </Text>
              </View>
              <Switch
                value={themeMode === 'dark'}
                onValueChange={toggleTheme}
                trackColor={{ false: palette.borderStrong, true: palette.primary }}
              />
            </View>

            <View style={{ gap: 10 }}>
              <Button
                label="Central de Ajuda & Segurança"
                variant="outline"
                icon="help-buoy-outline"
                onPress={() => router.push('/help')}
                fullWidth
              />
              <Button
                label="Alternar para Área do Chef (DuChef Pro)"
                variant="outline"
                icon="briefcase-outline"
                onPress={() => {
                  setRole('pro');
                  router.push('/pro');
                }}
                fullWidth
              />
              <Button
                label="Abrir Painel Administrativo"
                variant="outline"
                icon="layers-outline"
                onPress={() => {
                  setRole('admin');
                  router.push('/admin');
                }}
                fullWidth
              />
              <Button
                label="Tela inicial da demonstração"
                variant="ghost"
                icon="swap-horizontal-outline"
                onPress={() => router.push('/')}
                fullWidth
              />
              <Button
                label="Restaurar dados da demonstração"
                variant="danger"
                size="sm"
                icon="refresh-outline"
                onPress={() => resetDemoData()}
                fullWidth
              />
            </View>
          </View>
        </View>
      </ScrollView>

      <Modal visible={exportModal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <SectionTitle
              title="Exportação de dados (LGPD Demo)"
              actionLabel="Fechar"
              onAction={() => setExportModal(false)}
            />
            <ScrollView style={{ maxHeight: 360 }}>
              <Text selectable style={[styles.jsonTxt, { color: palette.text }]}>
                {exportJson}
              </Text>
            </ScrollView>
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
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: Fonts.bold, fontSize: 22 },
  name: { fontFamily: Fonts.bold, fontSize: 21 },
  sub: { fontFamily: Fonts.regular, fontSize: 14 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  notifRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: Radii.md, borderWidth: 1 },
  notifTitle: { fontFamily: Fonts.semiBold, fontSize: 14.5 },
  time: { fontFamily: Fonts.regular, fontSize: 12.5 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  settingTitle: { fontFamily: Fonts.semiBold, fontSize: 15.5 },
  input: { borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 12, paddingVertical: 10, fontFamily: Fonts.regular, fontSize: 14 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 18 },
  modalCard: { borderRadius: Radii.lg, borderWidth: 1, padding: 18, maxWidth: 640, width: '100%', alignSelf: 'center', gap: 12 },
  jsonTxt: { fontFamily: Fonts.regular, fontSize: 12, lineHeight: 18 },
});
