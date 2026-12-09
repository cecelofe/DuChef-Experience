import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { ComponentRef, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  CleanImage,
  EmptyState,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { FOOD_PHOTOS } from '@/src/data/photos';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';
import { getRelativeIsoDate } from '@/src/utils/dates';

const SAMPLE_PHOTOS = [
  { label: 'Tagliolini Trufado', url: FOOD_PHOTOS.trufflePasta },
  { label: 'Parrilla na Brasa', url: FOOD_PHOTOS.churrascoPicanha },
  { label: 'Sushi Omakase', url: FOOD_PHOTOS.sushiOmakase },
  { label: 'Mesa Posta', url: FOOD_PHOTOS.romanticDinner },
];

export default function CleanChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    palette,
    role,
    conversations,
    chefs,
    bookings,
    userProfile,
    proSettings,
    sendMessage,
    resendMessage,
    acceptProposalInChat,
    decideExtraExpense,
    blockUser,
    markConversationRead,
    showToast,
  } = useDuChef();

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const conv = conversations.find((c) => c.id === id);
  const chef = chefs.find((c) => c.id === conv?.chefId);
  const relatedBooking = bookings.find(
    (b) => b.chefId === conv?.chefId && b.clientName === conv?.clientName
  );
  const authorized = Boolean(
    conv &&
      (role === 'admin' ||
        (role === 'pro'
          ? conv.chefId === proSettings.activeChefId
          : conv.clientName === userProfile.name))
  );

  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [photoModal, setPhotoModal] = useState(false);
  const [busyMsgId, setBusyMsgId] = useState<string | null>(null);

  useEffect(() => {
    if (conv && authorized && conv.unreadCount > 0) {
      markConversationRead(conv.id);
    }
  }, [conv, authorized, markConversationRead]);

  if (!conv || !chef) {
    return (
      <View style={[styles.root, { backgroundColor: palette.background, justifyContent: 'center', padding: 20 }]}>
        <EmptyState
          icon="chatbubble-outline"
          title="Conversa não encontrada"
          description="Volte para a lista de mensagens."
          actionLabel="Voltar"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  if (!authorized) {
    return (
      <View style={[styles.root, { backgroundColor: palette.background, justifyContent: 'center', padding: 20 }]}>
        <EmptyState
          icon="lock-closed-outline"
          title="Acesso restrito à conversa"
          description="Somente o cliente titular e o profissional do atendimento podem abrir esta conversa."
          actionLabel="Voltar"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  const senderRole = role === 'pro' ? 'pro' : 'client';

  const handleSendText = () => {
    const clean = text.trim();
    if (!clean) return;
    sendMessage(conv.id, { sender: senderRole, kind: 'text', text: clean });
    setText('');
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const handleVoice = () => {
    if (recording) {
      setRecording(false);
      sendMessage(conv.id, {
        sender: senderRole,
        kind: 'voice',
        text: 'Áudio demonstrativo',
        voiceDurationSec: 16,
      });
      showToast('Áudio enviado', undefined, 'info');
    } else {
      setRecording(true);
    }
  };

  const handleSendMenu = () => {
    const menu = chef.menus[0];
    if (!menu) {
      showToast('Sem cardápio', 'Cadastre um cardápio antes de enviar no chat.', 'warning');
      return;
    }
    sendMessage(conv.id, {
      sender: senderRole,
      kind: 'menu',
      text: `Cardápio ${menu.title}`,
      menuData: {
        title: menu.title,
        pricePerGuest: menu.pricePerGuest,
        courses: menu.courses,
      },
    });
  };

  const handleSendProposal = () => {
    const menu = chef.menus[0];
    if (!menu) {
      showToast('Sem cardápio', 'Cadastre um cardápio antes de enviar proposta.', 'warning');
      return;
    }
    sendMessage(conv.id, {
      sender: senderRole,
      kind: 'proposal',
      text: 'Proposta comercial enviada:',
      proposalData: {
        title: menu.title,
        date: `${formatDateBR(getRelativeIsoDate(7))} · 20:00`,
        guests: 8,
        totalPrice: menu.pricePerGuest * 8 + 288,
        status: 'enviada',
      },
    });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.root, { backgroundColor: palette.background }]}
    >
      {/* Top Bar */}
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top + 8, 16),
            backgroundColor: palette.surface,
            borderBottomColor: palette.border,
          },
        ]}
      >
        <View style={styles.headerInner}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={21} color={palette.text} />
          </Pressable>
          <CleanImage
            uri={senderRole === 'pro' ? conv.clientAvatar : chef.avatar}
            style={styles.avatar}
          />
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerName, { color: palette.text }]} numberOfLines={1}>
              {senderRole === 'pro' ? conv.clientName : chef.name}
            </Text>
            <Text style={[styles.headerSub, { color: palette.textMuted }]}>
              Responde em {chef.responseTime}
            </Text>
          </View>
          {senderRole === 'client' ? (
            <Button
              label="Contratar"
              size="sm"
              onPress={() => router.push({ pathname: '/booking/new', params: { chefId: chef.id } })}
            />
          ) : null}
          <Pressable
            onPress={() => {
              blockUser(
                senderRole === 'pro' ? conv.clientName : chef.id,
                senderRole === 'pro' ? conv.clientName : chef.name,
                senderRole === 'pro' ? 'client' : 'pro',
                'Bloqueio preventivo solicitado via chat'
              );
            }}
            accessibilityLabel="Bloquear ou denunciar"
            style={styles.backBtn}
          >
            <Ionicons name="shield-outline" size={20} color={palette.textSecondary} />
          </Pressable>
        </View>

        {/* Booking Context Bar */}
        {relatedBooking ? (
          <View style={[styles.bookingStrip, { backgroundColor: palette.surfaceSecondary }]}>
            <Pressable
              onPress={() => router.push(`/booking/${relatedBooking.id}`)}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}
            >
              <Ionicons name="calendar-outline" size={15} color={palette.primary} />
              <Text style={[styles.bookingStripTxt, { color: palette.text }]} numberOfLines={1}>
                Reserva {relatedBooking.code} · {formatDateBR(relatedBooking.date)} · {relatedBooking.guests} pessoas
              </Text>
              <Text style={[styles.bookingLink, { color: palette.primary }]}>Ver</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push(`/live/${relatedBooking.id}`)}
              style={{ paddingHorizontal: 8, paddingVertical: 3 }}
            >
              <Text style={[styles.bookingLink, { color: palette.primary }]}>Live</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.messagesScroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {conv.messages.map((msg) => {
            const isMine = msg.sender === senderRole;
            return (
              <View key={msg.id} style={[styles.msgRow, isMine ? styles.right : styles.left]}>
                <View
                  style={[
                    styles.bubble,
                    {
                      backgroundColor: isMine ? palette.primary : palette.surfaceSecondary,
                      borderColor: isMine ? palette.primary : palette.border,
                    },
                  ]}
                >
                  {msg.kind === 'image' && msg.imageUrl ? (
                    <View style={{ gap: 6 }}>
                      <CleanImage uri={msg.imageUrl} style={styles.chatImg} />
                      <Text style={[styles.msgTxt, { color: isMine ? palette.primaryText : palette.text }]}>
                        {msg.text}
                      </Text>
                    </View>
                  ) : null}

                  {msg.kind === 'voice' ? (
                    <Pressable
                      onPress={() => setPlayingVoiceId((cur) => (cur === msg.id ? null : msg.id))}
                      style={styles.voiceRow}
                    >
                      <Ionicons
                        name={playingVoiceId === msg.id ? 'pause-circle' : 'play-circle'}
                        size={28}
                        color={isMine ? palette.primaryText : palette.primary}
                      />
                      <Text style={[styles.msgTxt, { color: isMine ? palette.primaryText : palette.text }]}>
                        {playingVoiceId === msg.id
                          ? 'Reproduzindo áudio...'
                          : `Áudio · 0:${msg.voiceDurationSec ?? 18}`}
                      </Text>
                    </Pressable>
                  ) : null}

                  {msg.kind === 'menu' && msg.menuData ? (
                    <View style={[styles.richCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                      <StatusPill label="Cardápio" tone="primary" />
                      <Text style={[styles.richTitle, { color: palette.text }]}>{msg.menuData.title}</Text>
                      {msg.menuData.courses.map((c) => (
                        <Text key={c} style={[styles.richSub, { color: palette.textSecondary }]}>
                          • {c}
                        </Text>
                      ))}
                      <Text style={[styles.richPrice, { color: palette.primary }]}>
                        {formatBRL(msg.menuData.pricePerGuest)}/pessoa
                      </Text>
                    </View>
                  ) : null}

                  {msg.kind === 'proposal' && msg.proposalData ? (
                    <View style={[styles.richCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                      <View style={styles.rowBetween}>
                        <StatusPill label="Orçamento" tone="info" />
                        <StatusPill
                          label={msg.proposalData.status === 'aceita' ? 'Aceito' : 'Pendente'}
                          tone={msg.proposalData.status === 'aceita' ? 'success' : 'warning'}
                        />
                      </View>
                      <Text style={[styles.richTitle, { color: palette.text }]}>{msg.proposalData.title}</Text>
                      <Text style={[styles.richSub, { color: palette.textSecondary }]}>
                        {msg.proposalData.date} · {msg.proposalData.guests} convidados
                      </Text>
                      <Text style={[styles.richPrice, { color: palette.primary }]}>
                        {formatBRL(msg.proposalData.totalPrice)}
                      </Text>
                      {msg.proposalData.status !== 'aceita' ? (
                        <Button
                          label={busyMsgId === msg.id ? 'Processando...' : 'Aceitar orçamento'}
                          size="sm"
                          disabled={busyMsgId === msg.id}
                          onPress={() => {
                            if (busyMsgId === msg.id) return;
                            setBusyMsgId(msg.id);
                            try {
                              acceptProposalInChat(conv.id, msg.id);
                            } finally {
                              setBusyMsgId(null);
                            }
                          }}
                        />
                      ) : null}
                    </View>
                  ) : null}

                  {msg.kind === 'extra_expense' && msg.extraExpenseData ? (
                    <View style={[styles.richCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                      <StatusPill
                        label={
                          msg.extraExpenseData.status === 'aprovada'
                            ? 'Despesa aprovada'
                            : msg.extraExpenseData.status === 'recusada'
                              ? 'Recusada'
                              : 'Aprovação pendente'
                        }
                        tone={
                          msg.extraExpenseData.status === 'aprovada'
                            ? 'success'
                            : msg.extraExpenseData.status === 'recusada'
                              ? 'danger'
                              : 'warning'
                        }
                      />
                      <Text style={[styles.richTitle, { color: palette.text }]}>
                        {msg.extraExpenseData.description}
                      </Text>
                      <Text style={[styles.richPrice, { color: palette.primary }]}>
                        {formatBRL(msg.extraExpenseData.amount)}
                      </Text>
                      {msg.extraExpenseData.status === 'pendente' && relatedBooking && senderRole === 'client' ? (
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                          <Button
                            label="Aprovar"
                            size="sm"
                            onPress={() =>
                              decideExtraExpense(relatedBooking.id, msg.extraExpenseData!.expenseId, 'aprovada')
                            }
                          />
                          <Button
                            label="Recusar"
                            size="sm"
                            variant="outline"
                            onPress={() =>
                              decideExtraExpense(relatedBooking.id, msg.extraExpenseData!.expenseId, 'recusada')
                            }
                          />
                        </View>
                      ) : null}
                    </View>
                  ) : null}

                  {(msg.kind === 'text' || msg.kind === 'status_update' || msg.kind === 'change_request') ? (
                    <Text style={[styles.msgTxt, { color: isMine ? palette.primaryText : palette.text }]}>
                      {msg.text}
                    </Text>
                  ) : null}

                  <View style={styles.metaRow}>
                    <Text
                      style={[
                        styles.timeTxt,
                        { color: isMine ? 'rgba(255,255,255,0.75)' : palette.textMuted },
                      ]}
                    >
                      {msg.timestamp}
                      {msg.deliveryState === 'sending' ? ' · Enviando...' : msg.deliveryState === 'failed' ? ' · Falhou' : ''}
                    </Text>
                    {msg.deliveryState === 'failed' ? (
                      <Pressable onPress={() => resendMessage(conv.id, msg.id)}>
                        <Text style={[styles.timeTxt, { color: palette.warning, textDecorationLine: 'underline' }]}>
                          Reenviar
                        </Text>
                      </Pressable>
                    ) : isMine ? (
                      <Ionicons
                        name="checkmark-done"
                        size={14}
                        color={isMine ? 'rgba(255,255,255,0.9)' : palette.primary}
                      />
                    ) : null}
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Composer */}
      <View
        style={[
          styles.composer,
          {
            backgroundColor: palette.surface,
            borderTopColor: palette.border,
            paddingBottom: Math.max(insets.bottom + 8, 12),
          },
        ]}
      >
        <View style={styles.composerInner}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            <Pressable
              onPress={() => setPhotoModal(true)}
              style={[styles.actionBtn, { backgroundColor: palette.surfaceSecondary }]}
            >
              <Ionicons name="image-outline" size={16} color={palette.text} />
              <Text style={[styles.actionTxt, { color: palette.text }]}>Foto</Text>
            </Pressable>
            <Pressable
              onPress={handleSendMenu}
              style={[styles.actionBtn, { backgroundColor: palette.surfaceSecondary }]}
            >
              <Ionicons name="restaurant-outline" size={16} color={palette.text} />
              <Text style={[styles.actionTxt, { color: palette.text }]}>Cardápio</Text>
            </Pressable>
            <Pressable
              onPress={handleSendProposal}
              style={[styles.actionBtn, { backgroundColor: palette.surfaceSecondary }]}
            >
              <Ionicons name="document-text-outline" size={16} color={palette.text} />
              <Text style={[styles.actionTxt, { color: palette.text }]}>Orçamento</Text>
            </Pressable>
            <Pressable
              onPress={handleVoice}
              style={[
                styles.actionBtn,
                { backgroundColor: recording ? palette.dangerSoft : palette.surfaceSecondary },
              ]}
            >
              <Ionicons
                name={recording ? 'stop-circle' : 'mic-outline'}
                size={16}
                color={recording ? palette.danger : palette.text}
              />
              <Text style={[styles.actionTxt, { color: recording ? palette.danger : palette.text }]}>
                {recording ? 'Enviar áudio' : 'Áudio'}
              </Text>
            </Pressable>
          </ScrollView>

          <View style={styles.inputRow}>
            <TextInput
              value={text}
              onChangeText={setText}
              onSubmitEditing={handleSendText}
              placeholder="Mensagem..."
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                { backgroundColor: palette.surfaceSecondary, borderColor: palette.border, color: palette.text },
              ]}
            />
            <Pressable
              onPress={handleSendText}
              accessibilityLabel="Enviar mensagem"
              style={[styles.sendBtn, { backgroundColor: palette.primary }]}
            >
              <Ionicons name="send" size={17} color={palette.primaryText} />
            </Pressable>
          </View>
        </View>
      </View>

      <Modal visible={photoModal} transparent animationType="fade" onRequestClose={() => setPhotoModal(false)}>
        <View style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}>
          <View style={[styles.modalSheet, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.richTitle, { color: palette.text }]}>Enviar fotografia (Demo)</Text>
              <Pressable onPress={() => setPhotoModal(false)}>
                <Ionicons name="close" size={22} color={palette.textSecondary} />
              </Pressable>
            </View>
            <View style={styles.photoGrid}>
              {SAMPLE_PHOTOS.map((p) => (
                <Pressable
                  key={p.label}
                  onPress={() => {
                    sendMessage(conv.id, {
                      sender: senderRole,
                      kind: 'image',
                      text: p.label,
                      imageUrl: p.url,
                    });
                    setPhotoModal(false);
                  }}
                  style={{ width: '48%', gap: 4 }}
                >
                  <CleanImage uri={p.url} style={{ width: '100%', height: 100, borderRadius: Radii.md }} />
                  <Text style={[styles.actionTxt, { color: palette.text }]}>{p.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { borderBottomWidth: 1, paddingHorizontal: 14, paddingBottom: 10, alignItems: 'center', gap: 10 },
  headerInner: { width: '100%', maxWidth: 820, flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn: { padding: 6 },
  avatar: { width: 42, height: 42, borderRadius: 21 },
  headerName: { fontFamily: Fonts.bold, fontSize: 16 },
  headerSub: { fontFamily: Fonts.regular, fontSize: 12.5 },
  bookingStrip: { width: '100%', maxWidth: 820, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radii.md },
  bookingStripTxt: { flex: 1, fontFamily: Fonts.medium, fontSize: 13 },
  bookingLink: { fontFamily: Fonts.bold, fontSize: 13 },
  messagesScroll: { padding: 16, paddingBottom: 24, alignItems: 'center' },
  container: { width: '100%', maxWidth: 820, gap: 12 },
  msgRow: { width: '100%' },
  right: { alignItems: 'flex-end' },
  left: { alignItems: 'flex-start' },
  bubble: { maxWidth: '82%', borderRadius: Radii.lg, borderWidth: 1, padding: 12, gap: 6 },
  msgTxt: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 21 },
  chatImg: { width: 220, height: 145, borderRadius: Radii.md },
  voiceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 170 },
  richCard: { borderRadius: Radii.md, borderWidth: 1, padding: 12, gap: 6, minWidth: 220 },
  richTitle: { fontFamily: Fonts.bold, fontSize: 15.5 },
  richSub: { fontFamily: Fonts.regular, fontSize: 13.5, lineHeight: 19 },
  richPrice: { fontFamily: Fonts.bold, fontSize: 15 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  timeTxt: { fontFamily: Fonts.regular, fontSize: 11.5 },
  composer: { borderTopWidth: 1, paddingHorizontal: 14, paddingTop: 10, alignItems: 'center' },
  composerInner: { width: '100%', maxWidth: 820, gap: 10 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radii.pill },
  actionTxt: { fontFamily: Fonts.medium, fontSize: 13 },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, borderWidth: 1, borderRadius: Radii.pill, paddingHorizontal: 16, paddingVertical: 10, fontFamily: Fonts.regular, fontSize: 15 },
  sendBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalSheet: { width: '100%', maxWidth: 440, borderRadius: Radii.xl, borderWidth: 1, padding: 18, gap: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
