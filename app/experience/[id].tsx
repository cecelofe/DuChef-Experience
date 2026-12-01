import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, CleanImage, Divider, EmptyState } from '@/src/components/ui/CleanPrimitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii } from '@/src/theme/tokens';

export default function ExperienceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { palette, experiences, chefs } = useDuChef();

  const exp = experiences.find((e) => e.id === id);
  if (!exp) {
    return (
      <View style={[styles.root, { backgroundColor: palette.background, justifyContent: 'center', padding: 20 }]}>
        <EmptyState
          icon="restaurant-outline"
          title="Experiência não encontrada"
          description="Volte à página inicial para escolher outra opção."
          actionLabel="Voltar"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  const chef = chefs.find((c) => c.id === exp.chefId);

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        <View style={styles.heroWrap}>
          <CleanImage uri={exp.image} style={styles.heroImg} label={exp.title} />
          <Pressable
            onPress={() => router.back()}
            style={[styles.backBtn, { top: Math.max(insets.top + 8, 14) }]}
          >
            <Ionicons name="arrow-back" size={20} color="#111816" />
          </Pressable>
        </View>

        <View style={styles.container}>
          <View style={{ gap: 6 }}>
            <Text style={[styles.title, { color: palette.text }]}>{exp.title}</Text>
            <Text style={[styles.subtitle, { color: palette.textSecondary }]}>{exp.subtitle}</Text>
            <Text style={[styles.meta, { color: palette.textMuted }]}>
              ★ {exp.rating.toFixed(2)} · {exp.duration} · {exp.minGuests}–{exp.maxGuests} convidados · {exp.locationLabel}
            </Text>
          </View>

          <Divider />

          <View style={{ gap: 8 }}>
            <Text style={[styles.secTitle, { color: palette.text }]}>O que você vai viver</Text>
            <Text style={[styles.bodyTxt, { color: palette.textSecondary }]}>{exp.description}</Text>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={[styles.secTitle, { color: palette.text }]}>Incluso</Text>
            {exp.included.map((item) => (
              <View key={item} style={styles.checkRow}>
                <Ionicons name="checkmark-circle-outline" size={18} color={palette.primary} />
                <Text style={[styles.bodyTxt, { color: palette.text }]}>{item}</Text>
              </View>
            ))}
          </View>

          {chef ? (
            <Pressable
              onPress={() => router.push(`/chef/${chef.id}`)}
              style={[styles.chefBox, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}
            >
              <CleanImage uri={chef.avatar} style={styles.chefAvatar} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.chefName, { color: palette.text }]}>{chef.name}</Text>
                <Text style={[styles.meta, { color: palette.textSecondary }]}>{chef.specialty}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      <View
        style={[
          styles.sticky,
          {
            backgroundColor: palette.surface,
            borderTopColor: palette.border,
            paddingBottom: Math.max(insets.bottom + 10, 14),
          },
        ]}
      >
        <View style={styles.stickyInner}>
          <View>
            <Text style={[styles.meta, { color: palette.textMuted }]}>Valor por pessoa</Text>
            <Text style={[styles.price, { color: palette.text }]}>{formatBRL(exp.pricePerGuest)}</Text>
          </View>
          <Button
            label="Contratar experiência"
            onPress={() =>
              router.push({
                pathname: '/booking/new',
                params: { chefId: exp.chefId, guests: String(exp.minGuests), service: exp.title },
              })
            }
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  heroWrap: { height: 260, position: 'relative' },
  heroImg: { width: '100%', height: '100%' },
  backBtn: {
    position: 'absolute',
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: { width: '100%', maxWidth: 820, alignSelf: 'center', padding: 18, gap: 20 },
  title: { fontFamily: Fonts.bold, fontSize: 24 },
  subtitle: { fontFamily: Fonts.regular, fontSize: 15.5 },
  meta: { fontFamily: Fonts.regular, fontSize: 13.5 },
  secTitle: { fontFamily: Fonts.bold, fontSize: 18 },
  bodyTxt: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 22 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chefBox: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: Radii.md, borderWidth: 1 },
  chefAvatar: { width: 52, height: 52, borderRadius: 26 },
  chefName: { fontFamily: Fonts.bold, fontSize: 16 },
  sticky: { position: 'absolute', bottom: 0, left: 0, right: 0, borderTopWidth: 1, paddingHorizontal: 18, paddingTop: 12, alignItems: 'center' },
  stickyInner: { width: '100%', maxWidth: 820, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  price: { fontFamily: Fonts.bold, fontSize: 21 },
});
