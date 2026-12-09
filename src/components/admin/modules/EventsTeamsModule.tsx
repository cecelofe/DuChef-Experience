import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import {
  AdminDetailModal,
  AdminFilterChips,
  AdminModuleHeader,
  AdminTable,
  AdminToolbar,
  AdminConfirmModal,
  InfoRow,
} from '@/src/components/admin/AdminUI';
import { Button, Chip, StatusPill } from '@/src/components/ui/CleanPrimitives';
import { canAdminPerform } from '@/src/services/privacyAndAudit';
import { rowsToCsv } from '@/src/services/demoExport';
import { saveTextFile } from '@/src/services/fileSave';
import { useDemoData } from '@/src/store/DemoDataContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii } from '@/src/theme/tokens';
import { DemoEventKind, DemoEventRecord, EventTeamRecord } from '@/src/types/v4';

const DEFAULT_EVENT_DATE = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);

const KIND_LABEL: Record<DemoEventKind, string> = {
  aniversario: 'Aniversário',
  casamento: 'Casamento',
  churrasco: 'Churrasco',
  confraternizacao: 'Confraternização',
  jantar: 'Jantar',
  corporativo: 'Corporativo',
};

export function EventsTeamsModule() {
  const { palette, platformSettings, chefs, showToast } = useDuChef();
  const store = useDemoData();
  const role = platformSettings.activeAdminRole;
  const canCreate = canAdminPerform(role, 'events', 'create');
  const canUpdate = canAdminPerform(role, 'events', 'update');
  const canExport = canAdminPerform(role, 'events', 'export');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [detail, setDetail] = useState<DemoEventRecord | null>(null);
  const [teamDetail, setTeamDetail] = useState<EventTeamRecord | null>(null);
  const [confirm, setConfirm] = useState<DemoEventRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    kind: 'aniversario' as DemoEventKind,
    clientName: '',
    city: 'São Paulo',
    date: DEFAULT_EVENT_DATE,
    guests: '20',
    budget: '2500',
    notes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.events.filter((event) => {
      if (statusFilter !== 'all' && event.status !== statusFilter) return false;
      if (!q) return true;
      return `${event.code} ${event.title} ${event.clientName} ${event.city} ${KIND_LABEL[event.kind]}`
        .toLowerCase()
        .includes(q);
    });
  }, [store.events, search, statusFilter]);

  const create = () => {
    const guests = Number(form.guests);
    const budget = Number(form.budget.replace(',', '.'));
    if (!form.title.trim() || !Number.isInteger(guests) || guests < 1 || !Number.isFinite(budget)) {
      showToast('Dados inválidos', 'Informe título, convidados inteiros e orçamento válido.', 'warning');
      return;
    }
    const event = store.createEvent({
      kind: form.kind,
      title: form.title.trim(),
      clientName: form.clientName.trim() || 'Cliente demo',
      city: form.city.trim() || 'São Paulo',
      date: form.date,
      time: '19:00',
      guests,
      budgetCents: Math.round(budget * 100),
      status: 'planejado',
      notes: form.notes.trim() || 'Evento criado no Admin demo.',
    });
    store.logAdminAction({
      actorRole: role,
      action: 'EVENT_CREATED',
      entity: 'event',
      entityId: event.id,
      summary: `Evento ${event.code} criado.`,
    });
    setFormOpen(false);
    showToast('Evento criado', event.code, 'success');
  };

  const updateStatus = (event: DemoEventRecord, status: DemoEventRecord['status']) => {
    if (!canUpdate) return;
    store.updateEventStatus(event.id, status);
    store.logAdminAction({
      actorRole: role,
      action: 'EVENT_STATUS',
      entity: 'event',
      entityId: event.id,
      summary: `${event.code}: ${event.status} → ${status}`,
    });
    showToast('Evento atualizado', `${event.code}: ${status}`, 'info');
    setConfirm(null);
    setDetail(null);
  };

  const exportCsv = async () => {
    if (!canExport) return;
    const rows = store.events.map((event) => ({
      codigo: event.code,
      tipo: event.kind,
      titulo: event.title,
      cliente: event.clientName,
      cidade: event.city,
      data: event.date,
      convidados: event.guests,
      orcamento_cents: event.budgetCents,
      status: event.status,
      equipe: event.teamId ?? '',
    }));
    const result = await saveTextFile('duchef-eventos-equipes.csv', rowsToCsv(rows), 'text/csv');
    if (result === 'unavailable') {
      showToast('Exportação indisponível', 'Este ambiente não permite salvar arquivos.', 'warning');
      return;
    }
    store.logAdminAction({
      actorRole: role,
      action: 'EVENTS_EXPORTED',
      entity: 'event',
      entityId: 'csv',
      summary: `${rows.length} eventos exportados.`,
    });
    showToast('CSV exportado', `${rows.length} eventos`, 'success');
  };

  const team = detail ? store.teams.find((t) => t.id === detail.teamId) : undefined;

  return (
    <View style={{ gap: 12 }}>
      <AdminModuleHeader
        title="Eventos & Equipes"
        subtitle="Orçamentos consolidados, funções, disponibilidade e substituições demonstrativas."
        badge={`${store.events.length} eventos`}
        actions={
          <>
            <Button label="Novo evento" size="sm" icon="add-outline" onPress={() => setFormOpen(true)} disabled={!canCreate} />
            <Button label="Exportar CSV" size="sm" variant="outline" icon="download-outline" onPress={exportCsv} disabled={!canExport} />
          </>
        }
      />
      <AdminToolbar search={search} onSearch={setSearch} placeholder="Buscar código, cliente, cidade...">
        <AdminFilterChips
          options={[
            { value: 'all', label: 'Todos' },
            { value: 'planejado', label: 'Planejados' },
            { value: 'confirmado', label: 'Confirmados' },
            { value: 'concluido', label: 'Concluídos' },
            { value: 'cancelado', label: 'Cancelados' },
          ]}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      </AdminToolbar>

      <AdminTable
        columns={[
          { key: 'event', label: 'Evento', flex: 2, render: (row) => (
            <View>
              <Text style={[styles.strong, { color: palette.text }]}>{row.code} · {row.title}</Text>
              <Text style={[styles.small, { color: palette.textMuted }]}>{KIND_LABEL[row.kind]} · {row.city} · {row.date}</Text>
            </View>
          ) },
          { key: 'client', label: 'Cliente', width: 140, render: (row) => <Text style={[styles.small, { color: palette.text }]}>{row.clientName}</Text> },
          { key: 'guests', label: 'Convidados', width: 95, render: (row) => <Text style={[styles.small, { color: palette.text }]}>{row.guests}</Text> },
          { key: 'budget', label: 'Orçamento', width: 120, render: (row) => <Text style={[styles.small, { color: palette.text }]}>{formatBRL(row.budgetCents / 100)}</Text> },
          { key: 'status', label: 'Status', width: 115, render: (row) => <StatusPill label={row.status} tone={row.status === 'confirmado' ? 'success' : row.status === 'cancelado' ? 'danger' : row.status === 'concluido' ? 'primary' : 'warning'} /> },
          { key: 'actions', label: 'Ações', width: 190, render: (row) => (
            <View style={styles.actions}>
              <Button label="Detalhes" size="sm" variant="ghost" onPress={() => setDetail(row)} />
              {row.status === 'planejado' ? <Button label="Confirmar" size="sm" onPress={() => updateStatus(row, 'confirmado')} disabled={!canUpdate} /> : null}
              {row.status !== 'cancelado' && row.status !== 'concluido' ? <Button label="Cancelar" size="sm" variant="ghost" onPress={() => setConfirm(row)} disabled={!canUpdate} /> : null}
            </View>
          ) },
        ]}
        rows={filtered}
        keyExtractor={(row) => row.id}
        pageSize={8}
        emptyTitle="Nenhum evento encontrado"
      />

      <AdminTable
        title="Equipes"
        columns={[
          { key: 'team', label: 'Equipe', flex: 1.5, render: (row) => (
            <View>
              <Text style={[styles.strong, { color: palette.text }]}>{row.id.slice(-8)}</Text>
              <Text style={[styles.small, { color: palette.textMuted }]}>{row.roles.length} funções</Text>
            </View>
          ) },
          { key: 'event', label: 'Evento', width: 140, render: (row) => <Text style={[styles.small, { color: palette.text }]}>{store.events.find((e) => e.id === row.eventId)?.code ?? '—'}</Text> },
          { key: 'lead', label: 'Chef líder', flex: 1, render: (row) => <Text style={[styles.small, { color: palette.text }]}>{chefs.find((c) => c.id === row.leadChefId)?.name ?? '—'}</Text> },
          { key: 'status', label: 'Status', width: 120, render: (row) => <StatusPill label={row.status} tone={row.status === 'confirmada' ? 'success' : row.status === 'cancelada' ? 'danger' : 'warning'} /> },
          { key: 'actions', label: 'Ações', width: 150, render: (row) => (
            <Button label="Ver equipe" size="sm" variant="outline" onPress={() => setTeamDetail(row)} />
          ) },
        ]}
        rows={store.teams}
        keyExtractor={(row) => row.id}
        pageSize={6}
        emptyTitle="Nenhuma equipe"
      />

      <AdminDetailModal
        visible={Boolean(detail)}
        title={detail ? `${detail.code} · ${detail.title}` : 'Evento'}
        subtitle={detail ? `${KIND_LABEL[detail.kind]} · ${detail.city} · ${detail.date} às ${detail.time}` : undefined}
        onClose={() => setDetail(null)}
        wide
        footer={
          detail ? (
            <>
              <Button label="Fechar" variant="outline" onPress={() => setDetail(null)} />
              {detail.status === 'planejado' ? <Button label="Confirmar evento" onPress={() => updateStatus(detail, 'confirmado')} disabled={!canUpdate} /> : null}
              {detail.status === 'confirmado' ? <Button label="Concluir" onPress={() => updateStatus(detail, 'concluido')} disabled={!canUpdate} /> : null}
            </>
          ) : null
        }
      >
        {detail ? (
          <View style={{ gap: 6 }}>
            <InfoRow label="Cliente" value={detail.clientName} />
            <InfoRow label="Convidados" value={String(detail.guests)} />
            <InfoRow label="Orçamento" value={formatBRL(detail.budgetCents / 100)} />
            <InfoRow label="Status" value={<StatusPill label={detail.status} tone={detail.status === 'confirmado' ? 'success' : 'warning'} />} />
            <InfoRow label="Observações" value={detail.notes} />
            <Text style={[styles.section, { color: palette.text }]}>Equipe vinculada</Text>
            {team ? (
              <>
                <InfoRow label="Status da equipe" value={<StatusPill label={team.status} tone={team.status === 'confirmada' ? 'success' : 'warning'} />} />
                {team.roles.map((teamRole) => (
                  <View key={teamRole.id} style={[styles.roleRow, { borderColor: palette.border }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.strong, { color: palette.text }]}>{teamRole.role} · {teamRole.professionalName}</Text>
                      <Text style={[styles.small, { color: palette.textMuted }]}>{formatBRL(teamRole.feeCents / 100)} · {teamRole.status}</Text>
                    </View>
                    <StatusPill label={teamRole.status} tone={teamRole.status === 'confirmado' ? 'success' : 'warning'} />
                  </View>
                ))}
              </>
            ) : (
              <Text style={[styles.small, { color: palette.textMuted }]}>Nenhuma equipe vinculada.</Text>
            )}
            <InfoRow label="Conflito de agenda" value="Validado pelo motor de recorrência/reservas da demo" />
          </View>
        ) : null}
      </AdminDetailModal>

      <AdminDetailModal
        visible={Boolean(teamDetail)}
        title={`Equipe ${teamDetail?.id.slice(-8) ?? ''}`}
        subtitle={teamDetail ? `${teamDetail.roles.length} funções · status ${teamDetail.status}` : undefined}
        onClose={() => setTeamDetail(null)}
      >
        {teamDetail ? (
          <View style={{ gap: 6 }}>
            {teamDetail.roles.map((teamRole) => (
              <View key={teamRole.id} style={[styles.roleRow, { borderColor: palette.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.strong, { color: palette.text }]}>{teamRole.role}</Text>
                  <Text style={[styles.small, { color: palette.textSecondary }]}>{teamRole.professionalName}</Text>
                  <Text style={[styles.small, { color: palette.textMuted }]}>{formatBRL(teamRole.feeCents / 100)}</Text>
                </View>
                <StatusPill label={teamRole.status} tone={teamRole.status === 'confirmado' ? 'success' : 'warning'} />
              </View>
            ))}
          </View>
        ) : null}
      </AdminDetailModal>

      <AdminDetailModal
        visible={formOpen}
        title="Novo evento demo"
        subtitle="Orçamento em centavos e equipe vinculada depois"
        onClose={() => setFormOpen(false)}
        footer={
          <>
            <Button label="Cancelar" variant="outline" onPress={() => setFormOpen(false)} />
            <Button label="Criar evento" onPress={create} disabled={!canCreate} />
          </>
        }
      >
        <Field label="Título" value={form.title} onChange={(title) => setForm((f) => ({ ...f, title }))} />
        <Field label="Cliente" value={form.clientName} onChange={(clientName) => setForm((f) => ({ ...f, clientName }))} />
        <Field label="Cidade" value={form.city} onChange={(city) => setForm((f) => ({ ...f, city }))} />
        <Field label="Data (AAAA-MM-DD)" value={form.date} onChange={(date) => setForm((f) => ({ ...f, date }))} />
        <View style={styles.twoFields}>
          <View style={{ flex: 1 }}><Field label="Convidados" value={form.guests} onChange={(guests) => setForm((f) => ({ ...f, guests }))} /></View>
          <View style={{ flex: 1 }}><Field label="Orçamento (R$)" value={form.budget} onChange={(budget) => setForm((f) => ({ ...f, budget }))} /></View>
        </View>
        <Field label="Observações" value={form.notes} onChange={(notes) => setForm((f) => ({ ...f, notes }))} />
        <Text style={[styles.label, { color: palette.text }]}>Tipo</Text>
        <View style={styles.chips}>
          {(Object.keys(KIND_LABEL) as DemoEventKind[]).map((kind) => (
            <Chip key={kind} label={KIND_LABEL[kind]} selected={form.kind === kind} onPress={() => setForm((f) => ({ ...f, kind }))} />
          ))}
        </View>
      </AdminDetailModal>

      <AdminConfirmModal
        visible={Boolean(confirm)}
        title="Cancelar evento?"
        message={confirm ? `O evento ${confirm.code} será cancelado na base demo. A ação é auditada e não processa reembolso real.` : ''}
        confirmLabel="Cancelar evento"
        destructive
        onConfirm={() => confirm && updateStatus(confirm, 'cancelado')}
        onCancel={() => setConfirm(null)}
      />
    </View>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const { palette } = useDuChef();
  return (
    <View style={{ gap: 4 }}>
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={label}
        placeholderTextColor={palette.textMuted}
        style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  strong: { fontFamily: Fonts.semiBold, fontSize: 13.5 },
  small: { fontFamily: Fonts.regular, fontSize: 12.3, lineHeight: 17 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  section: { fontFamily: Fonts.bold, fontSize: 14, marginTop: 8 },
  roleRow: { borderWidth: 1, borderRadius: Radii.sm, padding: 9, flexDirection: 'row', gap: 8, alignItems: 'center' },
  label: { fontFamily: Fonts.semiBold, fontSize: 13 },
  input: { borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 12, paddingVertical: 9, fontFamily: Fonts.regular, fontSize: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  twoFields: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
});
