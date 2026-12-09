import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import {
  AdminDetailModal,
  AdminFilterChips,
  AdminModuleHeader,
  AdminTable,
  AdminToolbar,
  InfoRow,
} from '@/src/components/admin/AdminUI';
import { Button, Chip, StatusPill } from '@/src/components/ui/CleanPrimitives';
import { canAdminPerform } from '@/src/services/privacyAndAudit';
import { useDemoData } from '@/src/store/DemoDataContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, Radii } from '@/src/theme/tokens';
import { SupportTicket } from '@/src/types/duchef';

export function SupportModule() {
  const { palette, platformSettings, supportTickets, updateSupportTicketStatus, showToast } = useDuChef();
  const store = useDemoData();
  const role = platformSettings.activeAdminRole;
  const canUpdate = canAdminPerform(role, 'support', 'update');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [detail, setDetail] = useState<SupportTicket | null>(null);
  const [reply, setReply] = useState('');
  const [internal, setInternal] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return supportTickets.filter((ticket) => {
      if (statusFilter !== 'all' && ticket.status !== statusFilter) return false;
      if (!q) return true;
      return `${ticket.id} ${ticket.requester} ${ticket.subject} ${ticket.priority}`.toLowerCase().includes(q);
    });
  }, [supportTickets, search, statusFilter]);

  const thread = detail
    ? store.ticketMessages.filter((message) => message.ticketId === detail.id)
    : [];

  const sendReply = () => {
    if (!detail || !canUpdate) return;
    const clean = reply.trim();
    if (clean.length < 3) {
      showToast('Resposta muito curta', 'Escreva ao menos 3 caracteres.', 'warning');
      return;
    }
    store.addTicketMessage({
      ticketId: detail.id,
      authorRole: 'admin',
      authorName: `Atendimento (${role})`,
      text: clean,
      internal,
    });
    store.logAdminAction({
      actorRole: role,
      action: internal ? 'TICKET_INTERNAL_NOTE' : 'TICKET_REPLY',
      entity: 'support_ticket',
      entityId: detail.id,
      summary: internal ? 'Anotação interna adicionada.' : 'Resposta enviada ao solicitante.',
    });
    if (!internal) updateSupportTicketStatus(detail.id, 'respondido');
    setReply('');
    setInternal(false);
    showToast(internal ? 'Anotação salva' : 'Resposta persistida', detail.id, 'success');
  };

  const reopen = (ticket: SupportTicket) => {
    if (!canUpdate) return;
    updateSupportTicketStatus(ticket.id, 'aberto');
    store.logAdminAction({
      actorRole: role,
      action: 'TICKET_REOPENED',
      entity: 'support_ticket',
      entityId: ticket.id,
      summary: `Chamado ${ticket.id} reaberto.`,
    });
  };

  const close = (ticket: SupportTicket) => {
    if (!canUpdate) return;
    updateSupportTicketStatus(ticket.id, 'fechado');
    store.logAdminAction({
      actorRole: role,
      action: 'TICKET_CLOSED',
      entity: 'support_ticket',
      entityId: ticket.id,
      summary: `Chamado ${ticket.id} encerrado.`,
    });
    setDetail(null);
  };

  return (
    <View style={{ gap: 12 }}>
      <AdminModuleHeader
        title="Central de atendimento"
        subtitle="Tickets, conversa persistida, anotações internas, prioridade e histórico."
        badge={`${supportTickets.filter((t) => t.status === 'aberto').length} abertos`}
      />
      <AdminToolbar search={search} onSearch={setSearch} placeholder="Buscar protocolo, solicitante ou assunto...">
        <AdminFilterChips
          options={[
            { value: 'all', label: 'Todos' },
            { value: 'aberto', label: 'Abertos' },
            { value: 'respondido', label: 'Respondidos' },
            { value: 'fechado', label: 'Fechados' },
          ]}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      </AdminToolbar>
      <AdminTable
        columns={[
          { key: 'id', label: 'Protocolo', width: 110, render: (row) => <Text style={[styles.strong, { color: palette.text }]}>{row.id}</Text> },
          { key: 'requester', label: 'Solicitante', flex: 1, render: (row) => (
            <View>
              <Text style={[styles.strong, { color: palette.text }]}>{row.requester}</Text>
              <Text style={[styles.small, { color: palette.textMuted }]}>{row.role}</Text>
            </View>
          ) },
          { key: 'subject', label: 'Assunto', flex: 2, render: (row) => <Text style={[styles.small, { color: palette.textSecondary }]} numberOfLines={2}>{row.subject}</Text> },
          { key: 'priority', label: 'Prioridade', width: 105, render: (row) => <StatusPill label={row.priority} tone={row.priority === 'alta' ? 'danger' : row.priority === 'media' ? 'warning' : 'neutral'} /> },
          { key: 'status', label: 'Status', width: 115, render: (row) => <StatusPill label={row.status} tone={row.status === 'fechado' ? 'success' : row.status === 'aberto' ? 'warning' : 'info'} /> },
          { key: 'actions', label: 'Ações', width: 160, render: (row) => (
            <View style={styles.actions}>
              <Button label="Abrir" size="sm" variant="outline" onPress={() => setDetail(row)} />
              {row.status === 'fechado' ? <Button label="Reabrir" size="sm" variant="ghost" onPress={() => reopen(row)} disabled={!canUpdate} /> : null}
            </View>
          ) },
        ]}
        rows={filtered}
        keyExtractor={(row) => row.id}
        pageSize={9}
        emptyTitle="Nenhum chamado encontrado"
      />

      <AdminDetailModal
        visible={Boolean(detail)}
        title={`Chamado ${detail?.id ?? ''}`}
        subtitle={detail ? `${detail.requester} · ${detail.role} · prioridade ${detail.priority}` : undefined}
        onClose={() => setDetail(null)}
        wide
        footer={
          detail ? (
            <>
              <Button label="Fechar painel" variant="outline" onPress={() => setDetail(null)} />
              {detail.status !== 'fechado' ? <Button label="Encerrar chamado" variant="danger" onPress={() => close(detail)} disabled={!canUpdate} /> : null}
              {detail.status === 'fechado' ? <Button label="Reabrir" onPress={() => reopen(detail)} disabled={!canUpdate} /> : null}
            </>
          ) : null
        }
      >
        {detail ? (
          <View style={{ gap: 10 }}>
            <InfoRow label="Assunto" value={detail.subject} />
            <InfoRow label="Aberto em" value={detail.date} />
            <InfoRow label="Status" value={<StatusPill label={detail.status} tone={detail.status === 'aberto' ? 'warning' : 'info'} />} />
            <View style={[styles.thread, { borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}>
              <Text style={[styles.threadTitle, { color: palette.text }]}>Conversa</Text>
              {thread.length === 0 ? (
                <Text style={[styles.small, { color: palette.textMuted }]}>Nenhuma mensagem persistida ainda.</Text>
              ) : (
                thread.map((message) => (
                  <View key={message.id} style={[styles.message, { backgroundColor: message.internal ? palette.warningSoft : palette.surface, borderColor: palette.border }]}>
                    <Text style={[styles.messageAuthor, { color: palette.text }]}>
                      {message.authorName} · {message.authorRole}{message.internal ? ' · interna' : ''}
                    </Text>
                    <Text style={[styles.small, { color: palette.textSecondary }]}>{message.text}</Text>
                    <Text style={[styles.small, { color: palette.textMuted }]}>{message.createdAt.slice(0, 16).replace('T', ' ')}</Text>
                  </View>
                ))
              )}
            </View>
            <Text style={[styles.label, { color: palette.text }]}>Responder</Text>
            <TextInput
              value={reply}
              onChangeText={setReply}
              multiline
              placeholder="Escreva uma resposta ou anotação interna..."
              placeholderTextColor={palette.textMuted}
              style={[styles.textarea, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
            />
            <View style={styles.chips}>
              <Chip label="Resposta ao cliente" selected={!internal} onPress={() => setInternal(false)} />
              <Chip label="Anotação interna" selected={internal} onPress={() => setInternal(true)} />
            </View>
            <Button label={internal ? 'Salvar anotação interna' : 'Enviar resposta'} icon="send-outline" onPress={sendReply} disabled={!canUpdate} />
            <Text style={[styles.small, { color: palette.textMuted }]}>
              A resposta é persistida localmente no repositório demo; nenhum e-mail ou WhatsApp é enviado.
            </Text>
          </View>
        ) : null}
      </AdminDetailModal>
    </View>
  );
}

const styles = StyleSheet.create({
  strong: { fontFamily: Fonts.semiBold, fontSize: 13.5 },
  small: { fontFamily: Fonts.regular, fontSize: 12.3, lineHeight: 17 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  label: { fontFamily: Fonts.semiBold, fontSize: 13 },
  thread: { borderWidth: 1, borderRadius: Radii.md, padding: 10, gap: 7 },
  threadTitle: { fontFamily: Fonts.bold, fontSize: 14 },
  message: { borderWidth: 1, borderRadius: Radii.sm, padding: 9, gap: 2 },
  messageAuthor: { fontFamily: Fonts.semiBold, fontSize: 12.5 },
  textarea: { borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 12, paddingVertical: 9, minHeight: 84, fontFamily: Fonts.regular, fontSize: 14, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
