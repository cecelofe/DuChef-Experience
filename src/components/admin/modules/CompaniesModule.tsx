import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import {
  AdminConfirmModal,
  AdminDetailModal,
  AdminFilterChips,
  AdminModuleHeader,
  AdminTable,
  AdminToolbar,
  InfoRow,
} from '@/src/components/admin/AdminUI';
import { Button, Chip, StatusPill } from '@/src/components/ui/CleanPrimitives';
import { canAdminPerform } from '@/src/services/privacyAndAudit';
import { rowsToCsv } from '@/src/services/demoExport';
import { saveTextFile } from '@/src/services/fileSave';
import { useDemoData } from '@/src/store/DemoDataContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii } from '@/src/theme/tokens';
import { CompanyRecord } from '@/src/types/v4';

export function CompaniesModule() {
  const { palette, platformSettings, showToast } = useDuChef();
  const store = useDemoData();
  const role = platformSettings.activeAdminRole;
  const canCreate = canAdminPerform(role, 'companies', 'create');
  const canUpdate = canAdminPerform(role, 'companies', 'update');
  const canExport = canAdminPerform(role, 'companies', 'export');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [detail, setDetail] = useState<CompanyRecord | null>(null);
  const [editing, setEditing] = useState<CompanyRecord | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<CompanyRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    city: '',
    segment: 'Tecnologia',
    responsibleName: '',
    email: '',
    approvalRequired: true,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.companies.filter((company) => {
      if (status !== 'all' && company.status !== status) return false;
      if (!q) return true;
      return `${company.name} ${company.city} ${company.segment} ${company.responsibleName}`
        .toLowerCase()
        .includes(q);
    });
  }, [store.companies, search, status]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', city: 'São Paulo', segment: 'Tecnologia', responsibleName: '', email: '', approvalRequired: true });
    setFormOpen(true);
  };

  const openEdit = (company: CompanyRecord) => {
    setEditing(company);
    setForm({
      name: company.name,
      city: company.city,
      segment: company.segment,
      responsibleName: company.responsibleName,
      email: company.email,
      approvalRequired: company.approvalRequired,
    });
    setFormOpen(true);
  };

  const save = () => {
    if (!form.name.trim()) {
      showToast('Informe o nome', 'O nome da empresa é obrigatório.', 'warning');
      return;
    }
    if (editing) {
      if (!canUpdate) return;
      store.updateCompany(editing.id, {
        name: form.name.trim(),
        city: form.city.trim() || editing.city,
        segment: form.segment.trim() || editing.segment,
        responsibleName: form.responsibleName.trim() || editing.responsibleName,
        email: form.email.trim() || editing.email,
        approvalRequired: form.approvalRequired,
      });
      store.logAdminAction({
        actorRole: role,
        action: 'COMPANY_UPDATED',
        entity: 'company',
        entityId: editing.id,
        summary: `Empresa ${form.name} atualizada.`,
      });
      showToast('Empresa atualizada', form.name, 'success');
    } else {
      if (!canCreate) return;
      const company = store.createCompany({
        name: form.name.trim(),
        legalName: `${form.name.trim()} — CNPJ DEMO`,
        city: form.city.trim() || 'São Paulo',
        segment: form.segment.trim() || 'Tecnologia',
        responsibleName: form.responsibleName.trim() || 'Responsável demo',
        email: form.email.trim() || 'empresa@exemplo.com.br',
        status: 'em_analise',
        approvalRequired: form.approvalRequired,
        costCenters: [
          {
            id: `cc-${Date.now()}`,
            label: 'Centro de custo principal',
            monthlyLimitCents: 500000,
            usedCents: 0,
          },
        ],
        users: [],
        branches: [],
      });
      store.logAdminAction({
        actorRole: role,
        action: 'COMPANY_CREATED',
        entity: 'company',
        entityId: company.id,
        summary: `Empresa ${company.name} criada.`,
      });
      showToast('Empresa criada', company.name, 'success');
    }
    setFormOpen(false);
  };

  const toggleStatus = () => {
    if (!confirmToggle) return;
    store.toggleCompanyStatus(confirmToggle.id);
    store.logAdminAction({
      actorRole: role,
      action: 'COMPANY_STATUS_TOGGLED',
      entity: 'company',
      entityId: confirmToggle.id,
      summary: `Status da empresa ${confirmToggle.name} alterado.`,
    });
    showToast('Status alterado', confirmToggle.name, 'info');
    setConfirmToggle(null);
  };

  const exportCsv = async () => {
    if (!canExport) return;
    const rows = filtered.map((company) => ({
      id: company.id,
      name: company.name,
      city: company.city,
      segment: company.segment,
      responsible: company.responsibleName,
      status: company.status,
      approval_required: company.approvalRequired,
      cost_centers: company.costCenters.length,
      users: company.users.length,
    }));
    const result = await saveTextFile('duchef-empresas.csv', rowsToCsv(rows), 'text/csv');
    if (result === 'unavailable') {
      showToast('Exportação indisponível', 'Este ambiente não permite salvar arquivos.', 'warning');
      return;
    }
    store.logAdminAction({
      actorRole: role,
      action: 'COMPANIES_EXPORTED',
      entity: 'company',
      entityId: 'csv',
      summary: `${rows.length} empresas exportadas em CSV.`,
    });
    showToast('CSV exportado', `${rows.length} empresas`, 'success');
  };

  return (
    <View style={{ gap: 12 }}>
      <AdminModuleHeader
        title="Empresas"
        subtitle="Contas corporativas, centros de custo, usuários e aprovações demonstrativas."
        badge={`${store.companies.length} contas`}
        actions={
          <>
            <Button label="Nova empresa" size="sm" icon="add-outline" onPress={openCreate} disabled={!canCreate} />
            <Button label="Exportar CSV" size="sm" variant="outline" icon="download-outline" onPress={exportCsv} disabled={!canExport} />
          </>
        }
      />
      <AdminToolbar search={search} onSearch={setSearch} placeholder="Buscar empresa, cidade, segmento...">
        <AdminFilterChips
          options={[
            { value: 'all', label: 'Todas' },
            { value: 'ativa', label: 'Ativas' },
            { value: 'em_analise', label: 'Em análise' },
            { value: 'suspensa', label: 'Suspensas' },
          ]}
          value={status}
          onChange={setStatus}
        />
      </AdminToolbar>

      <AdminTable
        columns={[
          {
            key: 'company',
            label: 'Empresa',
            flex: 2,
            render: (row) => (
              <View>
                <Text style={[styles.strong, { color: palette.text }]}>{row.name}</Text>
                <Text style={[styles.small, { color: palette.textMuted }]}>
                  {row.city} · {row.segment}
                </Text>
              </View>
            ),
          },
          { key: 'responsible', label: 'Responsável', flex: 1.4, render: (row) => <Text style={[styles.small, { color: palette.text }]}>{row.responsibleName}</Text> },
          {
            key: 'cost',
            label: 'Centro de custo',
            width: 150,
            render: (row) => (
              <Text style={[styles.small, { color: palette.text }]}>
                {row.costCenters[0] ? formatBRL(row.costCenters[0].usedCents / 100) : '—'} /{' '}
                {row.costCenters[0] ? formatBRL(row.costCenters[0].monthlyLimitCents / 100) : '—'}
              </Text>
            ),
          },
          {
            key: 'approval',
            label: 'Aprovação',
            width: 110,
            render: (row) => <StatusPill label={row.approvalRequired ? 'Obrigatória' : 'Livre'} tone={row.approvalRequired ? 'warning' : 'neutral'} />,
          },
          {
            key: 'status',
            label: 'Status',
            width: 110,
            render: (row) => <StatusPill label={row.status} tone={row.status === 'ativa' ? 'success' : row.status === 'em_analise' ? 'warning' : 'danger'} />,
          },
          {
            key: 'actions',
            label: 'Ações',
            width: 180,
            render: (row) => (
              <View style={styles.actions}>
                <Button label="Detalhes" size="sm" variant="ghost" onPress={() => setDetail(row)} />
                <Button label="Editar" size="sm" variant="outline" onPress={() => openEdit(row)} disabled={!canUpdate} />
                <Button label={row.status === 'ativa' ? 'Suspender' : 'Ativar'} size="sm" variant="ghost" onPress={() => setConfirmToggle(row)} disabled={!canUpdate} />
              </View>
            ),
          },
        ]}
        rows={filtered}
        keyExtractor={(row) => row.id}
        pageSize={8}
        emptyTitle="Nenhuma empresa encontrada"
      />

      <AdminDetailModal
        visible={Boolean(detail)}
        title={detail?.name ?? 'Empresa'}
        subtitle={detail ? `${detail.city} · ${detail.segment}` : undefined}
        onClose={() => setDetail(null)}
        wide
        footer={
          detail ? (
            <>
              <Button label="Fechar" variant="outline" onPress={() => setDetail(null)} />
              <Button label="Editar empresa" onPress={() => { const target = detail; setDetail(null); if (target) openEdit(target); }} disabled={!canUpdate} />
            </>
          ) : null
        }
      >
        {detail ? (
          <View style={{ gap: 8 }}>
            <InfoRow label="Razão social" value={detail.legalName} />
            <InfoRow label="Responsável" value={`${detail.responsibleName} · ${detail.email}`} />
            <InfoRow label="Status" value={<StatusPill label={detail.status} tone={detail.status === 'ativa' ? 'success' : 'warning'} />} />
            <InfoRow label="Aprovação interna" value={detail.approvalRequired ? 'Obrigatória' : 'Não obrigatória'} />
            <Text style={[styles.section, { color: palette.text }]}>Centros de custo</Text>
            {detail.costCenters.length === 0 ? (
              <Text style={[styles.small, { color: palette.textMuted }]}>Nenhum centro cadastrado.</Text>
            ) : (
              detail.costCenters.map((center) => (
                <View key={center.id} style={[styles.rowBox, { borderColor: palette.border }]}>
                  <Text style={[styles.small, { color: palette.text }]}>{center.label}</Text>
                  <Text style={[styles.small, { color: palette.textMuted }]}>
                    {formatBRL(center.usedCents / 100)} de {formatBRL(center.monthlyLimitCents / 100)} utilizados
                  </Text>
                </View>
              ))
            )}
            <Text style={[styles.section, { color: palette.text }]}>Usuários autorizados</Text>
            {detail.users.length === 0 ? (
              <Text style={[styles.small, { color: palette.textMuted }]}>Nenhum usuário cadastrado.</Text>
            ) : (
              detail.users.map((user) => (
                <View key={user.id} style={[styles.rowBox, { borderColor: palette.border }]}>
                  <Text style={[styles.small, { color: palette.text }]}>{user.name} · {user.role}</Text>
                  <Text style={[styles.small, { color: palette.textMuted }]}>{user.email}</Text>
                </View>
              ))
            )}
            <Text style={[styles.section, { color: palette.text }]}>Filiais</Text>
            <View style={styles.chips}>
              {detail.branches.map((branch) => (
                <Chip key={branch} label={branch} selected={false} onPress={() => undefined} />
              ))}
            </View>
          </View>
        ) : null}
      </AdminDetailModal>

      <AdminDetailModal
        visible={formOpen}
        title={editing ? 'Editar empresa' : 'Nova empresa demo'}
        subtitle="Dados sintéticos, sem CNPJ ou documento real"
        onClose={() => setFormOpen(false)}
        footer={
          <>
            <Button label="Cancelar" variant="outline" onPress={() => setFormOpen(false)} />
            <Button label={editing ? 'Salvar' : 'Criar empresa'} onPress={save} disabled={editing ? !canUpdate : !canCreate} />
          </>
        }
      >
        <FormField label="Nome" value={form.name} onChange={(value) => setForm((f) => ({ ...f, name: value }))} />
        <FormField label="Cidade" value={form.city} onChange={(value) => setForm((f) => ({ ...f, city: value }))} />
        <FormField label="Segmento" value={form.segment} onChange={(value) => setForm((f) => ({ ...f, segment: value }))} />
        <FormField label="Responsável" value={form.responsibleName} onChange={(value) => setForm((f) => ({ ...f, responsibleName: value }))} />
        <FormField label="E-mail" value={form.email} onChange={(value) => setForm((f) => ({ ...f, email: value }))} />
        <View style={styles.chips}>
          <Chip
            label="Aprovação interna obrigatória"
            selected={form.approvalRequired}
            onPress={() => setForm((f) => ({ ...f, approvalRequired: !f.approvalRequired }))}
          />
        </View>
      </AdminDetailModal>

      <AdminConfirmModal
        visible={Boolean(confirmToggle)}
        title={confirmToggle?.status === 'ativa' ? 'Suspender empresa?' : 'Ativar empresa?'}
        message={confirmToggle ? `A empresa ${confirmToggle.name} será ${confirmToggle.status === 'ativa' ? 'suspensa' : 'ativada'} na demonstração. A ação é auditada.` : ''}
        confirmLabel={confirmToggle?.status === 'ativa' ? 'Suspender' : 'Ativar'}
        destructive={confirmToggle?.status === 'ativa'}
        onConfirm={toggleStatus}
        onCancel={() => setConfirmToggle(null)}
      />
    </View>
  );
}

function FormField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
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
  rowBox: { borderWidth: 1, borderRadius: Radii.sm, padding: 9, gap: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  label: { fontFamily: Fonts.semiBold, fontSize: 13 },
  input: { borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 12, paddingVertical: 9, fontFamily: Fonts.regular, fontSize: 14 },
});
