import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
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
    notifications,
    markAllNotificationsRead,
    setRole,
    resetDemoData,
  } = useDuChef();

  const [showFavs, setShowFavs] = useState(false);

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
                label="Alternar para Área do Chef (DuChef Pro)"
                variant="outline"
                icon="briefcase-outline"
                onPress={() => {
                  setRole('pro');
                  router.push('/(pro)');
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
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  settingTitle: { fontFamily: Fonts.semiBold, fontSize: 15.5 },
});
