import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DuBadge, SmartImage } from '@/src/components/ui/Primitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, Radii } from '@/src/theme/tokens';

export default function ProMessagesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { palette, conversations } = useDuChef();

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
            <Text style={[styles.title, { color: palette.text }]}>Conversas com Clientes</Text>
            <DuBadge label="DuChef Pro" tone="forest" />
          </View>

          {conversations.map((conv) => {
            const last = conv.messages[conv.messages.length - 1];
            return (
              <Pressable
                key={conv.id}
                onPress={() => router.push(`/chat/${conv.id}`)}
                style={[
                  styles.card,
                  { backgroundColor: palette.card, borderColor: palette.border },
                ]}
              >
                <SmartImage uri={conv.clientAvatar} style={styles.avatar} />
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.name, { color: palette.text }]}>{conv.clientName}</Text>
                    <Text style={[styles.time, { color: palette.textMuted }]}>{conv.lastUpdated}</Text>
                  </View>
                  <Text style={[styles.preview, { color: palette.textSecondary }]} numberOfLines={1}>
                    {last?.text ?? ''}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 16, alignItems: 'center' },
  container: { width: '100%', maxWidth: 820, gap: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  title: { fontFamily: Fonts.displayBold, fontSize: 24 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, borderRadius: Radii.lg, borderWidth: 1 },
  avatar: { width: 50, height: 50, borderRadius: 25 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontFamily: Fonts.sansBold, fontSize: 15 },
  time: { fontFamily: Fonts.sans, fontSize: 11.5 },
  preview: { fontFamily: Fonts.sans, fontSize: 13 },
});
