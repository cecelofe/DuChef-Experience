import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import {
  AdminFilterChips,
  AdminModuleHeader,
  AdminTable,
  AdminToolbar,
  AdminDetailModal,
  InfoRow,
} from '@/src/components/admin/AdminUI';
import { Button, Chip, StatusPill } from '@/src/components/ui/CleanPrimitives';
import { canAdminPerform } from '@/src/services/privacyAndAudit';
import { useDemoData } from '@/src/store/DemoDataContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, Radii } from '@/src/theme/tokens';
import { CampaignStatus, CampaignType, MarketingCampaignRecord } from '@/src/types/v4';

const DEFAULT_START_DATE = new Date().toISOString().slice(0, 10);
const DEFAULT_END_DATE = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);

const TYPE_LABEL: Record<CampaignType, string> = {
  banner: 'Banner',
  offer: 'Oferta',
  featured: 'Destaque',
  notice: 'Aviso',
};

export function MarketingModule() {
  const { palette, platformSettings, showToast } = useDuChef();
  const store = useDemoData();
  const role = platformSettings.activeAdminRole;
  const canCreate = canAdminPerform(role, 'marketing', 'create');
  const canUpdate = canAdminPerform(role, 'marketing', 'update');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MarketingCampaignRecord | null>(null);
  const [form, setForm] = useState({
    title: '',
    subtitle: '',
    type: 'banner' as CampaignType,
    status: 'ativa' as CampaignStatus,
    startDate: DEFAULT_START_DATE,
    endDate: DEFAULT_END_DATE,
    segmentCity: 'Todas',
    ctaLabel: 'Explorar',
    route: '/client/explore',
    priority: '0',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.campaigns.filter((campaign) => {
      if (statusFilter !== 'all' && campaign.status !== statusFilter) return false;
      if (!q) return true;
      return `${campaign.title} ${campaign.subtitle} ${campaign.segmentCity}`.toLowerCase().includes(q);
    });
  }, [store.campaigns, search, statusFilter]);

  const activeCampaigns = store.campaigns.filter((campaign) => campaign.status === 'ativa');

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      subtitle: '',
      type: 'banner',
      status: 'ativa',
      startDate: DEFAULT_START_DATE,
      endDate: DEFAULT_END_DATE,
      segmentCity: 'Todas',
      ctaLabel: 'Explorar',
      route: '/client/explore',
      priority: '0',
    });
    setFormOpen(true);
  };

  const openEdit = (campaign: MarketingCampaignRecord) => {
    setEditing(campaign);
    setForm({
      title: campaign.title,
      subtitle: campaign.subtitle,
      type: campaign.type,
      status: campaign.status,
      startDate: campaign.startDate,
      endDate: campaign.endDate,
      segmentCity: campaign.segmentCity,
      ctaLabel: campaign.ctaLabel,
      route: campaign.route,
      priority: String(campaign.priority),
    });
    setFormOpen(true);
  };

  const save = () => {
    if (!form.title.trim()) {
      showToast('Informe o título', 'Campanhas precisam de um título.', 'warning');
      return;
    }
    const payload = {
      title: form.title.trim(),
      subtitle: form.subtitle.trim() || 'Campanha demonstrativa',
      type: form.type,
      status: form.status,
      startDate: form.startDate,
      endDate: form.endDate,
      segmentCity: form.segmentCity.trim() || 'Todas',
      ctaLabel: form.ctaLabel.trim() || 'Explorar',
      route: form.route.trim() || '/client/explore',
      priority: Number.isFinite(Number(form.priority)) ? Number(form.priority) : store.campaigns.length + 1,
    };
    if (editing) {
      store.updateCampaign(editing.id, payload);
      store.logAdminAction({
        actorRole: role,
        action: 'CAMPAIGN_UPDATED',
        entity: 'campaign',
        entityId: editing.id,
        summary: `Campanha ${payload.title} atualizada.`,
      });
      showToast('Campanha atualizada', payload.title, 'success');
    } else {
      const created = store.createCampaign(payload);
      store.logAdminAction({
        actorRole: role,
        action: 'CAMPAIGN_CREATED',
        entity: 'campaign',
        entityId: created.id,
        summary: `Campanha ${created.title} criada.`,
      });
      showToast('Campanha criada', payload.title, 'success');
    }
    setFormOpen(false);
  };

  const setStatus = (campaign: MarketingCampaignRecord, status: CampaignStatus) => {
    if (!canUpdate) return;
    store.setCampaignStatus(campaign.id, status);
    store.logAdminAction({
      actorRole: role,
      action: 'CAMPAIGN_STATUS',
      entity: 'campaign',
      entityId: campaign.id,
      summary: `${campaign.title}: ${campaign.status} → ${status}`,
    });
    showToast('Campanha atualizada', `${campaign.title}: ${status}`, 'info');
  };

  return (
    <View style={{ gap: 12 }}>
      <AdminModuleHeader
        title="Campanhas e conteúdo"
        subtitle="Banners e avisos refletem na Home do cliente quando ativos e dentro da vigência."
        badge={`${activeCampaigns.length} ativas`}
        actions={<Button label="Nova campanha" size="sm" icon="add-outline" onPress={openCreate} disabled={!canCreate} />}
      />
      <AdminToolbar search={search} onSearch={setSearch} placeholder="Buscar campanha, cidade...">
        <AdminFilterChips
          options={[
            { value: 'all', label: 'Todas' },
            { value: 'ativa', label: 'Ativas' },
            { value: 'pausada', label: 'Pausadas' },
            { value: 'encerrada', label: 'Encerradas' },
          ]}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      </AdminToolbar>

      <View style={[styles.preview, { backgroundColor: palette.primarySoft, borderColor: palette.primary }]}>
        <Text style={[styles.previewKicker, { color: palette.primary }]}>PRÉVIA DA HOME</Text>
        {activeCampaigns.slice(0, 2).map((campaign) => (
          <View key={campaign.id} style={{ gap: 2 }}>
            <Text style={[styles.previewTitle, { color: palette.text }]}>{campaign.title}</Text>
            <Text style={[styles.small, { color: palette.textSecondary }]}>{campaign.subtitle}</Text>
            <Text style={[styles.small, { color: palette.primary }]}>
              {TYPE_LABEL[campaign.type]} · {campaign.segmentCity} · até {campaign.endDate}
            </Text>
          </View>
        ))}
        {activeCampaigns.length === 0 ? (
          <Text style={[styles.small, { color: palette.textSecondary }]}>Nenhuma campanha ativa.</Text>
        ) : null}
      </View>

      <AdminTable
        columns={[
          { key: 'title', label: 'Campanha', flex: 2, render: (row) => (
            <View>
              <Text style={[styles.strong, { color: palette.text }]}>{row.title}</Text>
              <Text style={[styles.small, { color: palette.textMuted }]} numberOfLines={1}>{row.subtitle}</Text>
            </View>
          ) },
          { key: 'type', label: 'Tipo', width: 100, render: (row) => <StatusPill label={TYPE_LABEL[row.type]} tone="info" /> },
          { key: 'segment', label: 'Segmento', width: 120, render: (row) => <Text style={[styles.small, { color: palette.text }]}>{row.segmentCity}</Text> },
          { key: 'period', label: 'Vigência', width: 150, render: (row) => <Text style={[styles.small, { color: palette.text }]}>{row.startDate} → {row.endDate}</Text> },
          { key: 'status', label: 'Status', width: 110, render: (row) => <StatusPill label={row.status} tone={row.status === 'ativa' ? 'success' : row.status === 'pausada' ? 'warning' : 'neutral'} /> },
          { key: 'actions', label: 'Ações', width: 250, render: (row) => (
            <View style={styles.actions}>
              <Button label="Editar" size="sm" variant="outline" onPress={() => openEdit(row)} disabled={!canUpdate} />
              {row.status !== 'ativa' ? <Button label="Ativar" size="sm" onPress={() => setStatus(row, 'ativa')} disabled={!canUpdate} /> : null}
              {row.status === 'ativa' ? <Button label="Pausar" size="sm" variant="ghost" onPress={() => setStatus(row, 'pausada')} disabled={!canUpdate} /> : null}
              {row.status !== 'encerrada' ? <Button label="Encerrar" size="sm" variant="ghost" onPress={() => setStatus(row, 'encerrada')} disabled={!canUpdate} /> : null}
            </View>
          ) },
        ]}
        rows={filtered}
        keyExtractor={(row) => row.id}
        pageSize={8}
        emptyTitle="Nenhuma campanha encontrada"
      />

      <AdminDetailModal
        visible={formOpen}
        title={editing ? 'Editar campanha' : 'Nova campanha'}
        subtitle="A alteração reflete na Home demonstrativa do cliente"
        onClose={() => setFormOpen(false)}
        wide
        footer={
          <>
            <Button label="Cancelar" variant="outline" onPress={() => setFormOpen(false)} />
            <Button label={editing ? 'Salvar campanha' : 'Criar campanha'} onPress={save} disabled={editing ? !canUpdate : !canCreate} />
          </>
        }
      >
        <Field label="Título" value={form.title} onChange={(title) => setForm((f) => ({ ...f, title }))} />
        <Field label="Subtítulo" value={form.subtitle} onChange={(subtitle) => setForm((f) => ({ ...f, subtitle }))} />
        <Field label="Cidade/segmento" value={form.segmentCity} onChange={(segmentCity) => setForm((f) => ({ ...f, segmentCity }))} />
        <View style={styles.twoFields}>
          <View style={{ flex: 1 }}><Field label="Início (AAAA-MM-DD)" value={form.startDate} onChange={(startDate) => setForm((f) => ({ ...f, startDate }))} /></View>
          <View style={{ flex: 1 }}><Field label="Fim (AAAA-MM-DD)" value={form.endDate} onChange={(endDate) => setForm((f) => ({ ...f, endDate }))} /></View>
        </View>
        <Field label="Texto do botão" value={form.ctaLabel} onChange={(ctaLabel) => setForm((f) => ({ ...f, ctaLabel }))} />
        <Field label="Rota do botão" value={form.route} onChange={(route) => setForm((f) => ({ ...f, route }))} />
        <Field label="Prioridade (menor aparece primeiro)" value={form.priority} onChange={(priority) => setForm((f) => ({ ...f, priority }))} />
        <Text style={[styles.label, { color: palette.text }]}>Tipo</Text>
        <View style={styles.chips}>
          {(['banner', 'offer', 'featured', 'notice'] as CampaignType[]).map((type) => (
            <Chip key={type} label={TYPE_LABEL[type]} selected={form.type === type} onPress={() => setForm((f) => ({ ...f, type }))} />
          ))}
        </View>
        <Text style={[styles.label, { color: palette.text }]}>Status</Text>
        <View style={styles.chips}>
          {(['ativa', 'pausada', 'encerrada'] as CampaignStatus[]).map((status) => (
            <Chip key={status} label={status} selected={form.status === status} onPress={() => setForm((f) => ({ ...f, status }))} />
          ))}
        </View>
        <InfoRow label="Auditoria" value="Criação e alterações são registradas na trilha administrativa" />
      </AdminDetailModal>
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
  preview: { borderWidth: 1, borderRadius: Radii.md, padding: 13, gap: 6 },
  previewKicker: { fontFamily: Fonts.bold, fontSize: 11, letterSpacing: 0.8 },
  previewTitle: { fontFamily: Fonts.bold, fontSize: 17 },
  small: { fontFamily: Fonts.regular, fontSize: 12.3, lineHeight: 17 },
  strong: { fontFamily: Fonts.semiBold, fontSize: 13.5 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  label: { fontFamily: Fonts.semiBold, fontSize: 13 },
  input: { borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 12, paddingVertical: 9, fontFamily: Fonts.regular, fontSize: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  twoFields: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
});
