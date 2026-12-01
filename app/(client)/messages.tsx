import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DuBadge, EmptyState, SmartImage } from '@/src/components/ui/Primitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, Radii } from '@/src/theme/tokens';

export default function ClientMessagesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { palette, conversations, chefs } = useDuChef();
  const [search, setSearch] = useState('');

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations.filter((conv) => {
      const chef = chefs.find((c) => c.id === conv.chefId);
      if (!q) return true;
      return `${chef?.name ?? ''} ${conv.messages.at(-1)?.text ?? ''}`.toLowerCase().includes(q);
    });
  }, [conversations, chefs, search]);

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
          <View style={styles.header}>
            <Text style={[styles.title, { color: palette.text }]}>Central de Mensagens</Text>
            <DuBadge label={`${conversations.length} conversas`} tone="gold" />
          </View>

          <View
            style={[
              styles.searchWrap,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Ionicons name="search-outline" size={17} color={palette.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Buscar chef ou mensagem..."
              placeholderTextColor={palette.textMuted}
              style={[styles.searchInput, { color: palette.text }]}
            />
          </View>

          {list.length === 0 ? (
            <EmptyState
              icon="chatbubbles-outline"
              title="Nenhuma conversa encontrada"
              description="Inicie uma conversa diretamente pelo perfil de qualquer chef."
              actionLabel="Explorar chefs"
              onAction={() => router.push('/(client)/explore')}
            />
          ) : (
            <View style={{ gap: 10 }}>
              {list.map((conv) => {
                const chef = chefs.find((c) => c.id === conv.chefId);
                const last = conv.messages[conv.messages.length - 1];
                return (
                  <Pressable
                    key={conv.id}
                    onPress={() => router.push(`/chat/${conv.id}`)}
                    style={({ pressed }) => [
                      styles.convCard,
                      {
                        backgroundColor: palette.card,
                        borderColor: conv.unreadCount > 0 ? palette.champagne : palette.border,
                        opacity: pressed ? 0.92 : 1,
                      },
                    ]}
                  >
                    <View style={styles.avatarWrap}>
                      <SmartImage uri={chef?.avatar ?? ''} style={styles.avatar} />
                      <View style={styles.onlineDot} />
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.name, { color: palette.text }]} numberOfLines={1}>
                          {chef?.name ?? 'Chef DuChef'}
                        </Text>
                        <Text style={[styles.time, { color: palette.textMuted }]}>
                          {conv.lastUpdated}
                        </Text>
                      </View>
                      <Text style={[styles.specialty, { color: palette.champagneDark }]} numberOfLines={1}>
                        {chef?.title}
                      </Text>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.preview, { color: palette.textSecondary }]} numberOfLines={1}>
                          {last?.kind === 'voice'
                            ? `🎤 Áudio (${last.voiceDurationSec ?? 20}s)`
                            : last?.kind === 'image'
                              ? '📷 Foto enviada'
                              : last?.kind === 'proposal'
                                ? `📄 Proposta: ${last.proposalData?.title}`
                                : last?.kind === 'menu'
                                  ? `🍽️ Cardápio: ${last.menuData?.title}`
                                  : last?.text ?? ''}
                        </Text>
                        {conv.unreadCount > 0 ? (
                          <View style={[styles.unreadPill, { backgroundColor: palette.forest }]}>
                            <Text style={styles.unreadTxt}>{conv.unreadCount}</Text>
                          </View>
                        ) : (
                          <Ionicons name="checkmark-done" size={16} color={palette.champagne} />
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
  scroll: { paddingHorizontal: 16, alignItems: 'center' },
  container: { width: '100%', maxWidth: 820, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: Fonts.displayBold, fontSize: 25 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontFamily: Fonts.sans, fontSize: 14 },
  convCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  avatarWrap: { position: 'relative' },
  avatar: { width: 54, height: 54, borderRadius: 27 },
  onlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#2E9F6E',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  name: { fontFamily: Fonts.sansBold, fontSize: 15, flex: 1 },
  time: { fontFamily: Fonts.sans, fontSize: 11.5 },
  specialty: { fontFamily: Fonts.sansMedium, fontSize: 11.5 },
  preview: { fontFamily: Fonts.sans, fontSize: 13, flex: 1 },
  unreadPill: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadTxt: { color: '#C9A66B', fontFamily: Fonts.sansBold, fontSize: 11 },
});
