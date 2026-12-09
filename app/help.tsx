import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  Chip,
  Divider,
  SectionTitle,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { useDemoData } from '@/src/store/DemoDataContext';
import { Fonts, formatDateBR, Radii } from '@/src/theme/tokens';
import { SafetyIncident } from '@/src/types/duchef';

const FAQ_ITEMS = [
  {
    q: 'Como funciona o pagamento simulado na V3?',
    a: 'Todo pagamento desta versão é demonstrativo. Você só libera o pagamento após o profissional aceitar a solicitação e confirmar eventuais restrições alimentares.',
  },
  {
    q: 'Despesas extras podem ser cobradas sem eu saber?',
    a: 'Não. Qualquer despesa extra solicitada durante o atendimento exige aprovação explícita sua antes de entrar no total da reserva.',
  },
  {
    q: 'Quando minha localização é encerrada no DuChef Live?',
    a: 'Assim que o serviço é concluído, entregue ou cancelado — ou quando você toca em Encerrar compartilhamento — a sessão fecha e o endereço volta a ficar mascarado.',
  },
  {
    q: 'Como funcionam as restrições alimentares?',
    a: 'Suas alergias são preservadas na conversão de propostas em reservas e exigem confirmação explícita do profissional na ficha de segurança alimentar.',
  },
];

const CATEGORIES: { id: SafetyIncident['category']; label: string }[] = [
  { id: 'atraso', label: 'Atraso' },
  { id: 'ausencia', label: 'Ausência' },
  { id: 'entrega_nao_recebida', label: 'Entrega não recebida' },
  { id: 'servico_incompleto', label: 'Serviço incompleto' },
  { id: 'alergia_alimentar', label: 'Alergia alimentar' },
  { id: 'conduta', label: 'Conduta / Segurança' },
  { id: 'outro', label: 'Outro' },
];

export default function HelpCenterScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    palette,
    role,
    userProfile,
    chefs,
    proSettings,
    bookings,
    supportTickets,
    safetyIncidents,
    disputes,
    reportSafetyIncident,
    showToast,
  } = useDuChef();
  const { ticketMessages } = useDemoData();

  const activeChef = chefs.find((c) => c.id === proSettings.activeChefId);
  const visibleBookings =
    role === 'admin'
      ? bookings
      : role === 'pro'
        ? bookings.filter((b) => b.chefId === proSettings.activeChefId)
        : bookings.filter((b) => b.clientName === userProfile.name);
  const visibleTickets =
    role === 'admin'
      ? supportTickets
      : role === 'pro'
        ? supportTickets.filter((t) => t.role === 'Chef' && t.requester === activeChef?.name)
        : supportTickets.filter((t) => t.role === 'Cliente' && t.requester === userProfile.name);
  const visibleIncidents =
    role === 'admin'
      ? safetyIncidents
      : role === 'pro'
        ? safetyIncidents.filter(
            (i) => i.reporterRole === 'pro' && i.reporterName === activeChef?.name
          )
        : safetyIncidents.filter(
            (i) => i.reporterRole === 'client' && i.reporterName === userProfile.name
          );
  const initialBooking =
    visibleBookings.find((b) => b.id === bookingId) ?? visibleBookings[0];

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [selectedBookingId, setSelectedBookingId] = useState(initialBooking?.id ?? '');
  const [category, setCategory] = useState<SafetyIncident['category']>('atraso');
  const [description, setDescription] = useState('');

  const selectedBooking = visibleBookings.find((b) => b.id === selectedBookingId);

  const handleSubmit = () => {
    const clean = description.trim();
    if (clean.length < 8) {
      showToast('Descreva o ocorrido', 'Informe pelo menos 8 caracteres para registrar o chamado.', 'warning');
      return;
    }
    reportSafetyIncident({
      bookingCode: selectedBooking?.code ?? 'GERAL',
      reporterName: userProfile.name,
      reporterRole: role === 'pro' ? 'pro' : 'client',
      category,
      description: clean,
    });
    setDescription('');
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
          <View style={styles.headerRow}>
            <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Voltar">
              <Ionicons name="arrow-back" size={21} color={palette.text} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={[styles.kicker, { color: palette.primary }]}>CENTRAL DE AJUDA & SEGURANÇA</Text>
              <Text style={[styles.title, { color: palette.text }]}>Suporte e Ocorrências</Text>
            </View>
          </View>

          {/* FAQ */}
          <View style={{ gap: 10 }}>
            <SectionTitle title="Perguntas frequentes" />
            {FAQ_ITEMS.map((item, idx) => {
              const expanded = openFaq === idx;
              return (
                <Pressable
                  key={item.q}
                  onPress={() => setOpenFaq(expanded ? null : idx)}
                  style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.qTxt, { color: palette.text }]}>{item.q}</Text>
                    <Ionicons
                      name={expanded ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color={palette.textSecondary}
                    />
                  </View>
                  {expanded ? (
                    <Text style={[styles.sub, { color: palette.textSecondary }]}>{item.a}</Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          <Divider />

          {/* Open Support / Safety Incident */}
          <View style={[styles.card, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}>
            <SectionTitle
              title="Abrir chamado ou relatar incidente"
              subtitle="Vinculado à contratação selecionada e auditado no painel Admin"
            />
            {visibleBookings.length > 0 ? (
              <View style={styles.chipsWrap}>
                {visibleBookings.slice(0, 6).map((bk) => (
                  <Chip
                    key={bk.id}
                    label={`${bk.code} · ${formatDateBR(bk.date)}`}
                    selected={selectedBookingId === bk.id}
                    onPress={() => setSelectedBookingId(bk.id)}
                  />
                ))}
              </View>
            ) : null}

            <Text style={[styles.lbl, { color: palette.textSecondary }]}>Categoria</Text>
            <View style={styles.chipsWrap}>
              {CATEGORIES.map((c) => (
                <Chip
                  key={c.id}
                  label={c.label}
                  selected={category === c.id}
                  onPress={() => setCategory(c.id)}
                />
              ))}
            </View>

            <TextInput
              value={description}
              onChangeText={setDescription}
              multiline
              placeholder="Descreva o problema ocorrido com clareza..."
              placeholderTextColor={palette.textMuted}
              style={[
                styles.textArea,
                { color: palette.text, borderColor: palette.border, backgroundColor: palette.surface },
              ]}
            />
            <Button label="Registrar chamado de suporte" icon="shield-checkmark-outline" onPress={handleSubmit} />
          </View>

          <Divider />

          {/* Existing Tickets & Safety Incidents */}
          <View style={{ gap: 10 }}>
            <SectionTitle title={`Meus chamados (${visibleTickets.length + visibleIncidents.length})`} />
            {visibleIncidents.map((inc) => (
              <View
                key={inc.id}
                style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.qTxt, { color: palette.text }]}>
                    Incidente · {inc.category} ({inc.bookingCode})
                  </Text>
                  <StatusPill
                    label={inc.status === 'resolvido' ? 'Resolvido' : 'Aberto'}
                    tone={inc.status === 'resolvido' ? 'success' : 'warning'}
                  />
                </View>
                <Text style={[styles.sub, { color: palette.textSecondary }]}>{inc.description}</Text>
              </View>
            ))}
            {visibleTickets.map((tk) => (
              <View
                key={tk.id}
                style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.qTxt, { color: palette.text }]}>{tk.subject}</Text>
                  <StatusPill
                    label={tk.status === 'fechado' ? 'Fechado' : tk.status === 'respondido' ? 'Respondido' : 'Aberto'}
                    tone={tk.status === 'fechado' ? 'success' : 'info'}
                  />
                </View>
                <Text style={[styles.sub, { color: palette.textMuted }]}>
                  {tk.requester} · {tk.date}
                </Text>
                {ticketMessages.filter((message) => message.ticketId === tk.id && !message.internal).slice(-1).map((message) => (
                  <Text key={message.id} style={[styles.sub, { color: palette.textSecondary }]}>
                    Suporte: {message.text}
                  </Text>
                ))}
              </View>
            ))}
            {disputes.map((d) => (
              <View
                key={d.id}
                style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.qTxt, { color: palette.text }]}>Disputa · {d.bookingCode}</Text>
                  <StatusPill label={d.status} tone={d.status === 'resolvida' ? 'success' : 'warning'} />
                </View>
                <Text style={[styles.sub, { color: palette.textSecondary }]}>{d.reason}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 18 },
  container: { maxWidth: 680, width: '100%', alignSelf: 'center', gap: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  kicker: { fontFamily: Fonts.bold, fontSize: 11, letterSpacing: 0.7 },
  title: { fontFamily: Fonts.bold, fontSize: 21 },
  card: { borderRadius: Radii.lg, borderWidth: 1, padding: 14, gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  qTxt: { flex: 1, fontFamily: Fonts.semiBold, fontSize: 14.5 },
  sub: { fontFamily: Fonts.regular, fontSize: 13.5, lineHeight: 19 },
  lbl: { fontFamily: Fonts.semiBold, fontSize: 13 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  textArea: {
    minHeight: 84,
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: Fonts.regular,
    fontSize: 14,
    textAlignVertical: 'top',
  },
});
