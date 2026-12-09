import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CleanImage, EmptyState } from '@/src/components/ui/CleanPrimitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, Radii } from '@/src/theme/tokens';

export default function ProMessagesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { palette, conversations, proSettings } = useDuChef();
  const [search, setSearch] = useState('');

  // A professional only sees conversations addressed to their own profile.
  const myConversations = useMemo(
    () => conversations.filter((conv) => conv.chefId === proSettings.activeChefId),
    [conversations, proSettings.activeChefId]
  );

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myConversations.filter((conv) => {
      if (!q) return true;
      const last = conv.messages[conv.messages.length - 1];
      return `${conv.clientName} ${last?.text ?? ''}`.toLowerCase().includes(q);
    });
  }, [myConversations, search]);

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 12, 20), paddingBottom: 110 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.container}>
          <Text style={[styles.title, { color: palette.text }]}>Mensagens com Clientes</Text>

          <View
            style={[
              styles.searchWrap,
              { backgroundColor: palette.surfaceSecondary, borderColor: palette.border },
            ]}
          >
            <Ionicons name="search-outline" size={18} color={palette.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Buscar cliente ou mensagem..."
              placeholderTextColor={palette.textMuted}
              style={[styles.searchInput, { color: palette.text }]}
            />
          </View>

          {list.length === 0 ? (
            <EmptyState
              icon="chatbubble-outline"
              title="Nenhuma conversa"
              description="Quando um cliente iniciar um contato com o seu perfil, a conversa aparecerá aqui."
              actionLabel="Ver solicitações"
              onAction={() => router.push('/pro')}
            />
          ) : (
            list.map((conv) => {
              const last = conv.messages[conv.messages.length - 1];
              return (
                <Pressable
                  key={conv.id}
                  onPress={() => router.push(`/chat/${conv.id}`)}
                  style={({ pressed }) => [
                    styles.row,
                    {
                      borderBottomColor: palette.border,
                      backgroundColor: pressed ? palette.surfaceSecondary : 'transparent',
                    },
                  ]}
                >
                  <CleanImage uri={conv.clientAvatar} style={styles.avatar} />
                  <View style={{ flex: 1, gap: 3 }}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.name, { color: palette.text }]} numberOfLines={1}>
                        {conv.clientName}
                      </Text>
                      <Text style={[styles.time, { color: palette.textMuted }]}>{conv.lastUpdated}</Text>
                    </View>
                    <Text style={[styles.sub, { color: palette.textSecondary }]} numberOfLines={1}>
                      {last?.text ?? ''}
                    </Text>
                  </View>
                  {conv.unreadCount > 0 ? (
                    <View style={[styles.badge, { backgroundColor: palette.primary }]}>
                      <Text style={[styles.badgeTxt, { color: palette.primaryText }]}>
                        {conv.unreadCount}
                      </Text>
                    </View>
                  ) : (
                    <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
                  )}
                </Pressable>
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
  container: { width: '100%', maxWidth: 820, gap: 8 },
  title: { fontFamily: Fonts.bold, fontSize: 25, marginBottom: 4 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: Radii.md,
    borderWidth: 1,
    marginBottom: 6,
  },
  searchInput: { flex: 1, fontFamily: Fonts.regular, fontSize: 15 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
  },
  avatar: { width: 50, height: 50, borderRadius: 25 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { fontFamily: Fonts.bold, fontSize: 15.5, flex: 1 },
  time: { fontFamily: Fonts.regular, fontSize: 13 },
  sub: { fontFamily: Fonts.regular, fontSize: 14 },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeTxt: { fontFamily: Fonts.bold, fontSize: 12 },
});
