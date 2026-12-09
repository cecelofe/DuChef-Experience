import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CleanImage, EmptyState } from '@/src/components/ui/CleanPrimitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, Radii } from '@/src/theme/tokens';

export default function ClientMessagesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { palette, conversations, chefs, userProfile } = useDuChef();
  const [search, setSearch] = useState('');

  const myConversations = useMemo(
    () => conversations.filter((conv) => conv.clientName === userProfile.name),
    [conversations, userProfile.name]
  );

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myConversations.filter((conv) => {
      const chef = chefs.find((c) => c.id === conv.chefId);
      if (!q) return true;
      return `${chef?.name ?? ''} ${conv.messages.at(-1)?.text ?? ''}`.toLowerCase().includes(q);
    });
  }, [myConversations, chefs, search]);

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
          <Text style={[styles.title, { color: palette.text }]}>Mensagens</Text>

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
              placeholder="Buscar conversa..."
              placeholderTextColor={palette.textMuted}
              style={[styles.searchInput, { color: palette.text }]}
            />
          </View>

          {list.length === 0 ? (
            <EmptyState
              icon="chatbubble-outline"
              title="Nenhuma conversa"
              description="Inicie um papo direto pelo perfil de qualquer chef."
              actionLabel="Explorar chefs"
              onAction={() => router.push('/client/explore')}
            />
          ) : (
            <View style={{ gap: 2 }}>
              {list.map((conv) => {
                const chef = chefs.find((c) => c.id === conv.chefId);
                const last = conv.messages[conv.messages.length - 1];
                return (
                  <Pressable
                    key={conv.id}
                    onPress={() => router.push(`/chat/${conv.id}`)}
                    style={({ pressed }) => [
                      styles.convRow,
                      {
                        borderBottomColor: palette.border,
                        backgroundColor: pressed ? palette.surfaceSecondary : 'transparent',
                      },
                    ]}
                  >
                    <CleanImage uri={chef?.avatar ?? ''} style={styles.avatar} />
                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.name, { color: palette.text }]} numberOfLines={1}>
                          {chef?.name}
                        </Text>
                        <Text style={[styles.time, { color: palette.textMuted }]}>
                          {conv.lastUpdated}
                        </Text>
                      </View>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.preview, { color: palette.textSecondary }]} numberOfLines={1}>
                          {last?.kind === 'voice'
                            ? 'Áudio enviado'
                            : last?.kind === 'image'
                              ? 'Foto enviada'
                              : last?.kind === 'proposal'
                                ? `Orçamento: ${last.proposalData?.title}`
                                : last?.kind === 'menu'
                                  ? `Cardápio: ${last.menuData?.title}`
                                  : last?.text ?? ''}
                        </Text>
                        {conv.unreadCount > 0 ? (
                          <View style={[styles.badge, { backgroundColor: palette.primary }]}>
                            <Text style={[styles.badgeTxt, { color: palette.primaryText }]}>
                              {conv.unreadCount}
                            </Text>
                          </View>
                        ) : (
                          <Ionicons name="checkmark-done" size={16} color={palette.primary} />
                        )}
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 18, alignItems: 'center' },
  container: { width: '100%', maxWidth: 820, gap: 14 },
  title: { fontFamily: Fonts.bold, fontSize: 25 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontFamily: Fonts.regular, fontSize: 15 },
  convRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
  },
  avatar: { width: 52, height: 52, borderRadius: 26 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { fontFamily: Fonts.bold, fontSize: 15.5, flex: 1 },
  time: { fontFamily: Fonts.regular, fontSize: 13 },
  preview: { fontFamily: Fonts.regular, fontSize: 14, flex: 1 },
  badge: { minWidth: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeTxt: { fontFamily: Fonts.bold, fontSize: 12 },
});
