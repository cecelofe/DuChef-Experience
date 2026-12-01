import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { ComponentRef, useEffect, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DuBadge, DuButton, EmptyState, SmartImage } from '@/src/components/ui/Primitives';
import { FOOD_PHOTOS } from '@/src/data/photos';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii } from '@/src/theme/tokens';

const SAMPLE_CHAT_PHOTOS = [
  { label: 'Tagliolini Trufado', url: FOOD_PHOTOS.trufflePasta },
  { label: 'Parrilla na Brasa', url: FOOD_PHOTOS.churrascoPicanha },
  { label: 'Omakase Especial', url: FOOD_PHOTOS.sushiOmakase },
  { label: 'Mesa Romântica', url: FOOD_PHOTOS.romanticDinner },
];

export default function ChatRoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    palette,
    role,
    conversations,
    chefs,
    sendMessage,
    acceptProposalInChat,
    markConversationRead,
    showToast,
  } = useDuChef();

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const conv = conversations.find((c) => c.id === id);
  const chef = chefs.find((c) => c.id === conv?.chefId);

  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [photoPicker, setPhotoPicker] = useState(false);

  useEffect(() => {
    if (conv && conv.unreadCount > 0) {
      markConversationRead(conv.id);
    }
  }, [conv, markConversationRead]);

  if (!conv || !chef) {
    return (
      <View style={[styles.root, { backgroundColor: palette.background, justifyContent: 'center', padding: 20 }]}>
        <EmptyState
          icon="chatbubbles-outline"
          title="Conversa não encontrada"
          description="Volte para a central de mensagens para escolher uma conversa."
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

  const handleSendVoice = () => {
    if (recording) {
      setRecording(false);
      sendMessage(conv.id, {
        sender: senderRole,
        kind: 'voice',
        text: 'Mensagem de voz demonstrativa',
        voiceDurationSec: 18,
      });
      showToast('Áudio enviado (Demo)', 'Mensagem de voz demonstrativa entregue.', 'info');
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } else {
      setRecording(true);
    }
  };

  const handleShareMenu = () => {
    const menu = chef.menus[0];
    if (!menu) return;
    sendMessage(conv.id, {
      sender: senderRole,
      kind: 'menu',
      text: `Compartilhei o cardápio ${menu.title}`,
      menuData: {
        title: menu.title,
        pricePerGuest: menu.pricePerGuest,
        courses: menu.courses,
      },
    });
    showToast('Cardápio compartilhado', menu.title);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const handleShareProposal = () => {
    const menu = chef.menus[0];
    sendMessage(conv.id, {
      sender: senderRole,
      kind: 'proposal',
      text: 'Enviei uma proposta personalizada para confirmação:',
      proposalData: {
        title: menu?.title ?? 'Menu Autoral Exclusivo',
        date: '05/12/2026 · 20:00',
        guests: 6,
        totalPrice: (menu?.pricePerGuest ?? chef.startingPrice) * 6 + 180,
        status: 'enviada',
      },
    });
    showToast('Proposta enviada!', 'O destinatário pode aceitar direto no chat.');
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      {/* Chat Header */}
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
          <Pressable onPress={() => router.back()} style={styles.iconBtn}>
            <Ionicons name="arrow-back" size={21} color={palette.text} />
          </Pressable>
          <SmartImage
            uri={senderRole === 'pro' ? conv.clientAvatar : chef.avatar}
            style={styles.avatar}
          />
          <Pressable
            onPress={() => {
              if (senderRole === 'client') router.push(`/chef/${chef.id}`);
            }}
            style={{ flex: 1 }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Text style={[styles.headerName, { color: palette.text }]} numberOfLines={1}>
                {senderRole === 'pro' ? conv.clientName : chef.name}
              </Text>
              {senderRole === 'client' && chef.verified ? (
                <Ionicons name="shield-checkmark" size={14} color={palette.champagne} />
              ) : null}
            </View>
            <Text style={[styles.headerStatus, { color: palette.success }]}>
              Online agora · Resposta em {chef.responseTime}
            </Text>
          </Pressable>
          {senderRole === 'client' ? (
            <DuButton
              label="Contratar"
              size="sm"
              variant="gold"
              onPress={() => router.push({ pathname: '/booking/new', params: { chefId: chef.id } })}
            />
          ) : null}
        </View>
      </View>

      {/* Messages Stream */}
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.messagesScroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <View style={styles.demoPillRow}>
            <DuBadge label="Chat Demonstrativo com Respostas Automáticas" tone="muted" />
          </View>

          {conv.messages.map((msg) => {
            const isMine = msg.sender === senderRole;
            return (
              <View
                key={msg.id}
                style={[styles.msgRow, isMine ? styles.msgRowRight : styles.msgRowLeft]}
              >
                <View
                  style={[
                    styles.bubble,
                    {
                      backgroundColor: isMine ? palette.forest : palette.card,
                      borderColor: isMine ? palette.forest : palette.border,
                    },
                  ]}
                >
                  {msg.kind === 'image' && msg.imageUrl ? (
                    <View style={{ gap: 6 }}>
                      <SmartImage uri={msg.imageUrl} style={styles.chatImage} />
                      <Text style={[styles.msgText, { color: isMine ? '#FAF8F4' : palette.text }]}>
                        {msg.text}
                      </Text>
                    </View>
                  ) : null}

                  {msg.kind === 'voice' ? (
                    <Pressable
                      onPress={() =>
                        setPlayingVoiceId((cur) => (cur === msg.id ? null : msg.id))
                      }
                      style={styles.voiceBox}
                    >
                      <View style={styles.voicePlayBtn}>
                        <Ionicons
                          name={playingVoiceId === msg.id ? 'pause' : 'play'}
                          size={16}
                          color="#0F2E24"
                        />
                      </View>
                      <View style={{ flex: 1, gap: 4 }}>
                        <View style={styles.waveRow}>
                          {[10, 18, 12, 22, 16, 8, 20, 14, 18, 10, 15, 9].map((h, i) => (
                            <View
                              key={i}
                              style={[
                                styles.waveBar,
                                {
                                  height: h,
                                  backgroundColor:
                                    playingVoiceId === msg.id
                                      ? '#C9A66B'
                                      : isMine
                                        ? 'rgba(250,248,244,0.65)'
                                        : palette.textMuted,
                                },
                              ]}
                            />
                          ))}
                        </View>
                        <Text
                          style={[
                            styles.voiceCaption,
                            { color: isMine ? 'rgba(250,248,244,0.8)' : palette.textMuted },
                          ]}
                        >
                          {playingVoiceId === msg.id ? 'Reproduzindo áudio...' : `Áudio · 0:${msg.voiceDurationSec ?? 22}`}
                        </Text>
                      </View>
                    </Pressable>
                  ) : null}

                  {msg.kind === 'menu' && msg.menuData ? (
                    <View style={[styles.richCard, { backgroundColor: palette.background, borderColor: palette.champagne }]}>
                      <DuBadge label="Cardápio Compartilhado" tone="gold" icon="restaurant" />
                      <Text style={[styles.richTitle, { color: palette.text }]}>
                        {msg.menuData.title}
                      </Text>
                      {msg.menuData.courses.map((c) => (
                        <Text key={c} style={[styles.richBullet, { color: palette.textSecondary }]}>
                          • {c}
                        </Text>
                      ))}
                      <Text style={[styles.richPrice, { color: palette.forest }]}>
                        {formatBRL(msg.menuData.pricePerGuest)}/pessoa
                      </Text>
                    </View>
                  ) : null}

                  {msg.kind === 'proposal' && msg.proposalData ? (
                    <View style={[styles.richCard, { backgroundColor: palette.background, borderColor: palette.champagne }]}>
                      <View style={styles.rowBetween}>
                        <DuBadge label="Proposta Comercial" tone="forest" icon="document-text" />
                        <DuBadge
                          label={msg.proposalData.status === 'aceita' ? 'Aceita' : 'Aguardando'}
                          tone={msg.proposalData.status === 'aceita' ? 'success' : 'gold'}
                        />
                      </View>
                      <Text style={[styles.richTitle, { color: palette.text }]}>
                        {msg.proposalData.title}
                      </Text>
                      <Text style={[styles.richBullet, { color: palette.textSecondary }]}>
                        {msg.proposalData.date} · {msg.proposalData.guests} convidados
                      </Text>
                      <Text style={[styles.richPrice, { color: palette.forest }]}>
                        Total: {formatBRL(msg.proposalData.totalPrice)}
                      </Text>
                      {msg.proposalData.status !== 'aceita' ? (
                        <DuButton
                          label="Aceitar proposta"
                          variant="gold"
                          size="sm"
                          onPress={() => acceptProposalInChat(conv.id, msg.id)}
                        />
                      ) : null}
                    </View>
                  ) : null}

                  {msg.kind === 'text' ? (
                    <Text style={[styles.msgText, { color: isMine ? '#FAF8F4' : palette.text }]}>
                      {msg.text}
                    </Text>
                  ) : null}

                  <View style={styles.metaRow}>
                    <Text
                      style={[
                        styles.msgTime,
                        { color: isMine ? 'rgba(250,248,244,0.68)' : palette.textMuted },
                      ]}
                    >
                      {msg.timestamp}
                    </Text>
                    {isMine ? (
                      <Ionicons
                        name="checkmark-done"
                        size={14}
                        color={msg.read ? '#C9A66B' : 'rgba(250,248,244,0.55)'}
                      />
                    ) : null}
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Rich Actions Strip + Input Composer */}
      <View
        style={[
          styles.composerWrap,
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
              onPress={() => setPhotoPicker(true)}
              style={[styles.actionChip, { backgroundColor: palette.surfaceMuted }]}
            >
              <Ionicons name="image-outline" size={14} color={palette.forest} />
              <Text style={[styles.actionChipTxt, { color: palette.text }]}>Enviar foto</Text>
            </Pressable>
            <Pressable
              onPress={handleShareMenu}
              style={[styles.actionChip, { backgroundColor: palette.surfaceMuted }]}
            >
              <Ionicons name="restaurant-outline" size={14} color={palette.forest} />
              <Text style={[styles.actionChipTxt, { color: palette.text }]}>Enviar cardápio</Text>
            </Pressable>
            <Pressable
              onPress={handleShareProposal}
              style={[styles.actionChip, { backgroundColor: palette.surfaceMuted }]}
            >
              <Ionicons name="document-text-outline" size={14} color={palette.forest} />
              <Text style={[styles.actionChipTxt, { color: palette.text }]}>Enviar proposta</Text>
            </Pressable>
            <Pressable
              onPress={handleSendVoice}
              style={[
                styles.actionChip,
                { backgroundColor: recording ? palette.dangerSoft : palette.surfaceMuted },
              ]}
            >
              <Ionicons
                name={recording ? 'stop-circle' : 'mic-outline'}
                size={14}
                color={recording ? palette.danger : palette.forest}
              />
              <Text
                style={[
                  styles.actionChipTxt,
                  { color: recording ? palette.danger : palette.text },
                ]}
              >
                {recording ? 'Parar & enviar áudio' : 'Áudio demo'}
              </Text>
            </Pressable>
          </ScrollView>

          <View style={styles.inputRow}>
            <TextInput
              value={text}
              onChangeText={setText}
              onSubmitEditing={handleSendText}
              placeholder="Escreva sua mensagem..."
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                { backgroundColor: palette.background, borderColor: palette.border, color: palette.text },
              ]}
            />
            <Pressable
              onPress={handleSendText}
              accessibilityLabel="Enviar mensagem"
              style={[styles.sendBtn, { backgroundColor: palette.forest }]}
            >
              <Ionicons name="send" size={17} color="#C9A66B" />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Simulated Photo Picker Modal */}
      <Modal visible={photoPicker} transparent animationType="fade" onRequestClose={() => setPhotoPicker(false)}>
        <View style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}>
          <View style={[styles.modalSheet, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.richTitle, { color: palette.text }]}>
                Enviar foto gastronômica (Demo)
              </Text>
              <Pressable onPress={() => setPhotoPicker(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={palette.textSecondary} />
              </Pressable>
            </View>
            <View style={styles.photoGrid}>
              {SAMPLE_CHAT_PHOTOS.map((item) => (
                <Pressable
                  key={item.label}
                  onPress={() => {
                    sendMessage(conv.id, {
                      sender: senderRole,
                      kind: 'image',
                      text: `Referência enviada: ${item.label}`,
                      imageUrl: item.url,
                    });
                    setPhotoPicker(false);
                    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
                  }}
                  style={styles.photoChoice}
                >
                  <SmartImage uri={item.url} style={styles.photoChoiceImg} />
                  <Text style={[styles.photoChoiceLbl, { color: palette.text }]}>{item.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { borderBottomWidth: 1, paddingHorizontal: 14, paddingBottom: 12, alignItems: 'center' },
  headerInner: { width: '100%', maxWidth: 820, flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBtn: { padding: 6 },
  avatar: { width: 42, height: 42, borderRadius: 21 },
  headerName: { fontFamily: Fonts.sansBold, fontSize: 15 },
  headerStatus: { fontFamily: Fonts.sansMedium, fontSize: 11.5 },
  messagesScroll: { padding: 16, paddingBottom: 24, alignItems: 'center' },
  container: { width: '100%', maxWidth: 820, gap: 12 },
  demoPillRow: { alignItems: 'center', marginBottom: 4 },
  msgRow: { width: '100%' },
  msgRowRight: { alignItems: 'flex-end' },
  msgRowLeft: { alignItems: 'flex-start' },
  bubble: { maxWidth: '84%', borderRadius: Radii.lg, borderWidth: 1, padding: 12, gap: 6 },
  msgText: { fontFamily: Fonts.sans, fontSize: 14, lineHeight: 20 },
  chatImage: { width: 220, height: 145, borderRadius: Radii.md },
  voiceBox: { flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 200 },
  voicePlayBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#C9A66B', alignItems: 'center', justifyContent: 'center' },
  waveRow: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 24 },
  waveBar: { width: 3, borderRadius: 2 },
  voiceCaption: { fontFamily: Fonts.sansMedium, fontSize: 11 },
  richCard: { borderRadius: Radii.md, borderWidth: 1, padding: 12, gap: 6, minWidth: 230 },
  richTitle: { fontFamily: Fonts.displayBold, fontSize: 16 },
  richBullet: { fontFamily: Fonts.sans, fontSize: 12.5, lineHeight: 18 },
  richPrice: { fontFamily: Fonts.sansBold, fontSize: 15, marginTop: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  msgTime: { fontFamily: Fonts.sans, fontSize: 10.5 },
  composerWrap: { borderTopWidth: 1, paddingHorizontal: 14, paddingTop: 10, alignItems: 'center' },
  composerInner: { width: '100%', maxWidth: 820, gap: 10 },
  actionChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 6, borderRadius: Radii.pill },
  actionChipTxt: { fontFamily: Fonts.sansSemiBold, fontSize: 12 },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, borderWidth: 1, borderRadius: Radii.pill, paddingHorizontal: 15, paddingVertical: 10, fontFamily: Fonts.sans, fontSize: 14 },
  sendBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalSheet: { width: '100%', maxWidth: 460, borderRadius: Radii.xl, borderWidth: 1, padding: 18, gap: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photoChoice: { width: '48%', gap: 4 },
  photoChoiceImg: { width: '100%', height: 105, borderRadius: Radii.md },
  photoChoiceLbl: { fontFamily: Fonts.sansSemiBold, fontSize: 12 },
});
