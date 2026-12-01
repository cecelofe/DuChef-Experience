import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DuBadge, DuButton, DuCard, EmptyState, SmartImage } from '@/src/components/ui/Primitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL } from '@/src/theme/tokens';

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
          icon="sparkles-outline"
          title="Experiência não encontrada"
          description="Explore outras experiências gastronômicas na página inicial."
          actionLabel="Voltar"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  const chef = chefs.find((c) => c.id === exp.chefId);

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>
        <View style={styles.hero}>
          <SmartImage uri={exp.image} style={styles.heroImg} />
          <LinearGradient
            colors={['rgba(9,30,23,0.35)', 'rgba(9,30,23,0.88)']}
            style={[styles.heroGrad, { paddingTop: Math.max(insets.top + 8, 16) }]}
          >
            <Pressable onPress={() => router.back()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={20} color="#FAF8F4" />
            </Pressable>
            <View style={{ gap: 6 }}>
              <DuBadge label={exp.badge} tone="gold" icon="sparkles" />
              <Text style={styles.heroTitle}>{exp.title}</Text>
              <Text style={styles.heroSub}>{exp.subtitle}</Text>
            </View>
          </LinearGradient>
        </View>

        <View style={styles.container}>
          <DuCard style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Text style={[styles.metaVal, { color: palette.text }]}>★ {exp.rating.toFixed(2)}</Text>
              <Text style={[styles.metaLbl, { color: palette.textMuted }]}>Avaliação</Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={[styles.metaVal, { color: palette.text }]}>{exp.duration}</Text>
              <Text style={[styles.metaLbl, { color: palette.textMuted }]}>Duração</Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={[styles.metaVal, { color: palette.text }]}>
                {exp.minGuests}-{exp.maxGuests}
              </Text>
              <Text style={[styles.metaLbl, { color: palette.textMuted }]}>Convidados</Text>
            </View>
          </DuCard>

          <DuCard style={{ gap: 10 }}>
            <Text style={[styles.secTitle, { color: palette.text }]}>Sobre a experiência</Text>
            <Text style={[styles.bodyTxt, { color: palette.textSecondary }]}>{exp.description}</Text>
            <Text style={[styles.locLabel, { color: palette.champagneDark }]}>{exp.locationLabel}</Text>
          </DuCard>

          <DuCard style={{ gap: 10 }}>
            <Text style={[styles.secTitle, { color: palette.text }]}>Destaques & O que está incluso</Text>
            {exp.highlights.map((h) => (
              <View key={h} style={styles.checkRow}>
                <Ionicons name="sparkles" size={15} color={palette.champagne} />
                <Text style={[styles.bodyTxt, { color: palette.text }]}>{h}</Text>
              </View>
            ))}
            <View style={[styles.div, { backgroundColor: palette.border }]} />
            {exp.included.map((inc) => (
              <View key={inc} style={styles.checkRow}>
                <Ionicons name="checkmark-circle" size={16} color={palette.success} />
                <Text style={[styles.bodyTxt, { color: palette.textSecondary }]}>{inc}</Text>
              </View>
            ))}
          </DuCard>

          {chef ? (
            <Pressable onPress={() => router.push(`/chef/${chef.id}`)}>
              <DuCard style={styles.chefRow}>
                <SmartImage uri={chef.avatar} style={styles.chefAvatar} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.metaLbl, { color: palette.champagneDark }]}>CHEF RESPONSÁVEL</Text>
                  <Text style={[styles.chefName, { color: palette.text }]}>{chef.name}</Text>
                  <Text style={[styles.metaLbl, { color: palette.textMuted }]} numberOfLines={1}>
                    {chef.title}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={palette.textMuted} />
              </DuCard>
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
            <Text style={[styles.metaLbl, { color: palette.textMuted }]}>Investimento</Text>
            <Text style={[styles.stickyPrice, { color: palette.text }]}>
              {formatBRL(exp.pricePerGuest)}
              <Text style={[styles.metaLbl, { color: palette.textMuted }]}> /pessoa</Text>
            </Text>
          </View>
          <DuButton
            label="Reservar Experiência"
            variant="gold"
            iconRight="arrow-forward"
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
  hero: { height: 300, position: 'relative', backgroundColor: '#091E17' },
  heroImg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  heroGrad: { flex: 1, justifyContent: 'space-between', padding: 18 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(9,30,23,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: { color: '#FAF8F4', fontFamily: Fonts.displayBold, fontSize: 25, lineHeight: 31 },
  heroSub: { color: 'rgba(250,248,244,0.82)', fontFamily: Fonts.sans, fontSize: 13.5 },
  container: { width: '100%', maxWidth: 820, alignSelf: 'center', padding: 16, gap: 16 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-around' },
  metaItem: { alignItems: 'center' },
  metaVal: { fontFamily: Fonts.displayBold, fontSize: 18 },
  metaLbl: { fontFamily: Fonts.sans, fontSize: 12 },
  secTitle: { fontFamily: Fonts.displayBold, fontSize: 19 },
  bodyTxt: { fontFamily: Fonts.sans, fontSize: 14, lineHeight: 21 },
  locLabel: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  div: { height: 1, marginVertical: 4 },
  chefRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  chefAvatar: { width: 54, height: 54, borderRadius: 27 },
  chefName: { fontFamily: Fonts.displayBold, fontSize: 17 },
  sticky: { position: 'absolute', bottom: 0, left: 0, right: 0, borderTopWidth: 1, paddingHorizontal: 16, paddingTop: 12, alignItems: 'center' },
  stickyInner: { width: '100%', maxWidth: 820, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stickyPrice: { fontFamily: Fonts.displayBold, fontSize: 20 },
});
