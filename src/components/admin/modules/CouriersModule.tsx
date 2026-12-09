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
import { rowsToCsv } from '@/src/services/demoExport';
import { saveTextFile } from '@/src/services/fileSave';
import { useDemoData } from '@/src/store/DemoDataContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii } from '@/src/theme/tokens';
import { CourierRecord, DeliveryAssignmentRecord } from '@/src/types/v4';

const STATUS_TONE: Record<string, 'success' | 'warning' | 'danger' | 'info' | 'neutral'> = {
  disponivel: 'success',
  em_entrega: 'info',
  offline: 'neutral',
  pendente: 'warning',
  aceita: 'info',
  retirada: 'info',
  em_rota: 'primary' as never,
  entregue: 'success',
  falha: 'danger',
  recusada: 'danger',
};

export function CouriersModule() {
  const { palette, platformSettings, showToast } = useDuChef();
  const store = useDemoData();
  const role = platformSettings.activeAdminRole;
  const canUpdate = canAdminPerform(role, 'couriers', 'update');
  const canCreate = canAdminPerform(role, 'couriers', 'create');
  const canExport = canAdminPerform(role, 'couriers', 'export');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [courierForm, setCourierForm] = useState(false);
  const [assignTarget, setAssignTarget] = useState<CourierRecord | null>(null);
  const [orderCode, setOrderCode] = useState('');
  const [detail, setDetail] = useState<DeliveryAssignmentRecord | null>(null);
  const [form, setForm] = useState({ name: '', phone: '', city: 'São Paulo', vehicle: 'moto' as CourierRecord['vehicle'] });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.couriers.filter((courier) => {
      if (statusFilter !== 'all' && courier.status !== statusFilter) return false;
      if (!q) return true;
      return `${courier.name} ${courier.city} ${courier.vehicle}`.toLowerCase().includes(q);
    });
  }, [store.couriers, search, statusFilter]);

  const pendingOrders = useMemo(
    () =>
      [...store.cartOrders]
        .filter((order) => order.status !== 'entregue' && order.status !== 'cancelado')
        .map((order) => order.code),
    [store.cartOrders]
  );

  const createCourier = () => {
    if (!form.name.trim()) {
      showToast('Informe o nome', 'O entregador demonstrativo precisa de um nome.', 'warning');
      return;
    }
    const courier = store.addCourier({
      name: form.name.trim(),
      phone: form.phone.trim() || '(00) 00000-0000',
      city: form.city.trim() || 'São Paulo',
      vehicle: form.vehicle,
      status: 'disponivel',
      rating: 5,
      deliveries: 0,
      earningsCents: 0,
    });
    store.logAdminAction({
      actorRole: role,
      action: 'COURIER_CREATED',
      entity: 'courier',
      entityId: courier.id,
      summary: `Entregador ${courier.name} criado.`,
    });
    setCourierForm(false);
    setForm({ name: '', phone: '', city: 'São Paulo', vehicle: 'moto' });
    showToast('Entregador criado', courier.name, 'success');
  };

  const toggleCourier = (courier: CourierRecord) => {
    if (!canUpdate) return;
    const next = courier.status === 'offline' ? 'disponivel' : 'offline';
    store.setCourierStatus(courier.id, next);
    store.logAdminAction({
      actorRole: role,
      action: 'COURIER_STATUS',
      entity: 'courier',
      entityId: courier.id,
      summary: `${courier.name}: ${courier.status} → ${next}`,
    });
    showToast('Status atualizado', `${courier.name}: ${next}`, 'info');
  };

  const assign = () => {
    if (!assignTarget || !orderCode.trim()) {
      showToast('Dados incompletos', 'Informe o pedido e o entregador.', 'warning');
      return;
    }
    const assignment = store.assignDelivery({
      orderCode: orderCode.trim(),
      courierId: assignTarget.id,
      city: assignTarget.city,
      pin: String(1000 + Math.floor(Math.random() * 9000)),
    });
    store.logAdminAction({
      actorRole: role,
      action: 'DELIVERY_ASSIGNED',
      entity: 'delivery_assignment',
      entityId: assignment.id,
      summary: `${orderCode} atribuído a ${assignTarget.name}.`,
    });
    setAssignTarget(null);
    setOrderCode('');
    showToast('Entrega atribuída', `${orderCode} · ${assignTarget.name}`, 'success');
  };

  const updateAssignment = (assignment: DeliveryAssignmentRecord, status: DeliveryAssignmentRecord['status']) => {
    if (!canUpdate) return;
    store.updateAssignmentStatus(assignment.id, status);
    store.logAdminAction({
      actorRole: role,
      action: 'DELIVERY_ASSIGNMENT_STATUS',
      entity: 'delivery_assignment',
      entityId: assignment.id,
      summary: `${assignment.orderCode}: ${assignment.status} → ${status}`,
    });
    showToast('Entrega atualizada', `${assignment.orderCode}: ${status}`, 'info');
    setDetail(null);
  };

  const exportCsv = async () => {
    if (!canExport) return;
    const rows = store.couriers.map((courier) => ({
      id: courier.id,
      nome: courier.name,
      cidade: courier.city,
      veiculo: courier.vehicle,
      status: courier.status,
      avaliacao: courier.rating,
      entregas: courier.deliveries,
      ganhos_cents: courier.earningsCents,
    }));
    const result = await saveTextFile('duchef-entregadores.csv', rowsToCsv(rows), 'text/csv');
    if (result === 'unavailable') {
      showToast('Exportação indisponível', 'Este ambiente não permite salvar arquivos.', 'warning');
      return;
    }
    store.logAdminAction({
      actorRole: role,
      action: 'COURIERS_EXPORTED',
      entity: 'courier',
      entityId: 'csv',
      summary: `${rows.length} entregadores exportados.`,
    });
    showToast('CSV exportado', `${rows.length} entregadores`, 'success');
  };

  return (
    <View style={{ gap: 12 }}>
      <AdminModuleHeader
        title="Entregadores"
        subtitle="Fila demonstrativa, atribuição, PIN, tentativas e ganhos — sem logística real."
        badge={`${store.couriers.length} entregadores`}
        actions={
          <>
            <Button label="Novo entregador" size="sm" icon="add-outline" onPress={() => setCourierForm(true)} disabled={!canCreate} />
            <Button label="Exportar CSV" size="sm" variant="outline" icon="download-outline" onPress={exportCsv} disabled={!canExport} />
          </>
        }
      />
      <View style={styles.statsRow}>
        <Stat label="Disponíveis" value={store.couriers.filter((c) => c.status === 'disponivel').length} tone="success" />
        <Stat label="Em entrega" value={store.couriers.filter((c) => c.status === 'em_entrega').length} tone="info" />
        <Stat label="Entregas demo" value={store.deliveryAssignments.filter((a) => a.status === 'entregue').length} tone="primary" />
        <Stat label="Ganhos demo" value={formatBRL(store.couriers.reduce((acc, c) => acc + c.earningsCents, 0) / 100)} tone="neutral" />
      </View>
      <AdminToolbar search={search} onSearch={setSearch} placeholder="Buscar entregador, cidade ou veículo...">
        <AdminFilterChips
          options={[
            { value: 'all', label: 'Todos' },
            { value: 'disponivel', label: 'Disponíveis' },
            { value: 'em_entrega', label: 'Em entrega' },
            { value: 'offline', label: 'Offline' },
          ]}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      </AdminToolbar>
      <AdminTable
        columns={[
          { key: 'name', label: 'Entregador', flex: 1.6, render: (row) => (
            <View>
              <Text style={[styles.strong, { color: palette.text }]}>{row.name}</Text>
              <Text style={[styles.small, { color: palette.textMuted }]}>{row.city} · {row.vehicle}</Text>
            </View>
          ) },
          { key: 'status', label: 'Status', width: 120, render: (row) => <StatusPill label={row.status} tone={row.status === 'disponivel' ? 'success' : row.status === 'em_entrega' ? 'info' : 'neutral'} /> },
          { key: 'rating', label: 'Avaliação', width: 100, render: (row) => <Text style={[styles.small, { color: palette.text }]}>★ {row.rating.toFixed(2)}</Text> },
          { key: 'deliveries', label: 'Entregas', width: 90, render: (row) => <Text style={[styles.small, { color: palette.text }]}>{row.deliveries}</Text> },
          { key: 'earnings', label: 'Ganhos', width: 110, render: (row) => <Text style={[styles.small, { color: palette.text }]}>{formatBRL(row.earningsCents / 100)}</Text> },
          { key: 'actions', label: 'Ações', width: 190, render: (row) => (
            <View style={styles.actions}>
              <Button label="Atribuir" size="sm" variant="outline" onPress={() => { setAssignTarget(row); setOrderCode(pendingOrders[0] ?? ''); }} disabled={!canUpdate} />
              <Button label={row.status === 'offline' ? 'Ativar' : 'Pausar'} size="sm" variant="ghost" onPress={() => toggleCourier(row)} disabled={!canUpdate} />
            </View>
          ) },
        ]}
        rows={filtered}
        keyExtractor={(row) => row.id}
        pageSize={8}
        emptyTitle="Nenhum entregador encontrado"
      />

      <AdminTable
        title="Fila de entregas"
        columns={[
          { key: 'order', label: 'Pedido', width: 150, render: (row) => <Text style={[styles.strong, { color: palette.text }]}>{row.orderCode}</Text> },
          { key: 'courier', label: 'Entregador', flex: 1, render: (row) => <Text style={[styles.small, { color: palette.text }]}>{store.couriers.find((c) => c.id === row.courierId)?.name ?? '—'}</Text> },
          { key: 'city', label: 'Cidade', width: 120, render: (row) => <Text style={[styles.small, { color: palette.text }]}>{row.city}</Text> },
          { key: 'status', label: 'Status', width: 120, render: (row) => <StatusPill label={row.status} tone={row.status === 'entregue' ? 'success' : row.status === 'falha' || row.status === 'recusada' ? 'danger' : 'warning'} /> },
          { key: 'attempts', label: 'Tentativas', width: 90, render: (row) => <Text style={[styles.small, { color: palette.text }]}>{row.attempts}</Text> },
          { key: 'actions', label: 'Ações', width: 220, render: (row) => (
            <View style={styles.actions}>
              <Button label="Detalhes" size="sm" variant="ghost" onPress={() => setDetail(row)} />
              {row.status === 'pendente' ? <Button label="Aceitar" size="sm" onPress={() => updateAssignment(row, 'aceita')} disabled={!canUpdate} /> : null}
              {row.status === 'aceita' ? <Button label="Retirada" size="sm" onPress={() => updateAssignment(row, 'retirada')} disabled={!canUpdate} /> : null}
              {row.status === 'retirada' ? <Button label="Em rota" size="sm" onPress={() => updateAssignment(row, 'em_rota')} disabled={!canUpdate} /> : null}
              {row.status === 'em_rota' ? <Button label="Entregar" size="sm" onPress={() => updateAssignment(row, 'entregue')} disabled={!canUpdate} /> : null}
            </View>
          ) },
        ]}
        rows={store.deliveryAssignments}
        keyExtractor={(row) => row.id}
        pageSize={6}
        emptyTitle="Nenhuma entrega na fila"
      />

      <AdminDetailModal
        visible={Boolean(assignTarget)}
        title="Atribuir entrega"
        subtitle={assignTarget ? `${assignTarget.name} · ${assignTarget.city} · ${assignTarget.vehicle}` : undefined}
        onClose={() => setAssignTarget(null)}
        footer={
          <>
            <Button label="Cancelar" variant="outline" onPress={() => setAssignTarget(null)} />
            <Button label="Atribuir entrega" onPress={assign} disabled={!canUpdate} />
          </>
        }
      >
        <Text style={[styles.label, { color: palette.text }]}>Código do pedido</Text>
        <TextInput
          value={orderCode}
          onChangeText={setOrderCode}
          placeholder="PED-2026-..."
          placeholderTextColor={palette.textMuted}
          style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
        />
        <View style={styles.chips}>
          {pendingOrders.slice(0, 6).map((code) => (
            <Chip key={code} label={code} selected={orderCode === code} onPress={() => setOrderCode(code)} />
          ))}
        </View>
        <InfoRow label="PIN" value="Gerado automaticamente na atribuição" />
        <InfoRow label="Integração Live" value="A sessão demonstrativa pode ser aberta pelo pedido" />
      </AdminDetailModal>

      <AdminDetailModal
        visible={Boolean(detail)}
        title={detail?.orderCode ?? 'Entrega'}
        subtitle={detail ? `${detail.city} · PIN ${detail.pin}` : undefined}
        onClose={() => setDetail(null)}
        footer={
          detail ? (
            <>
              <Button label="Fechar" variant="outline" onPress={() => setDetail(null)} />
              {detail.status === 'em_rota' ? <Button label="Confirmar entrega" onPress={() => updateAssignment(detail, 'entregue')} disabled={!canUpdate} /> : null}
              {detail.status !== 'entregue' && detail.status !== 'falha' ? <Button label="Registrar falha" variant="danger" onPress={() => updateAssignment(detail, 'falha')} disabled={!canUpdate} /> : null}
            </>
          ) : null
        }
      >
        {detail ? (
          <View style={{ gap: 6 }}>
            <InfoRow label="Entregador" value={store.couriers.find((c) => c.id === detail.courierId)?.name ?? '—'} />
            <InfoRow label="Status" value={<StatusPill label={detail.status} tone={STATUS_TONE[detail.status] ?? 'neutral'} />} />
            <InfoRow label="Tentativas" value={String(detail.attempts)} />
            <InfoRow label="Observações" value={detail.notes} />
            <InfoRow label="Atualizado" value={detail.updatedAt.slice(0, 16).replace('T', ' ')} />
          </View>
        ) : null}
      </AdminDetailModal>

      <AdminDetailModal
        visible={courierForm}
        title="Novo entregador demo"
        subtitle="Cadastro local, sem vínculo com empresas reais"
        onClose={() => setCourierForm(false)}
        footer={
          <>
            <Button label="Cancelar" variant="outline" onPress={() => setCourierForm(false)} />
            <Button label="Criar entregador" onPress={createCourier} disabled={!canCreate} />
          </>
        }
      >
        <Text style={[styles.label, { color: palette.text }]}>Nome</Text>
        <TextInput value={form.name} onChangeText={(name) => setForm((f) => ({ ...f, name }))} style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]} placeholder="Nome do entregador" placeholderTextColor={palette.textMuted} />
        <Text style={[styles.label, { color: palette.text }]}>Telefone</Text>
        <TextInput value={form.phone} onChangeText={(phone) => setForm((f) => ({ ...f, phone }))} style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]} placeholder="(00) 00000-0000" placeholderTextColor={palette.textMuted} />
        <Text style={[styles.label, { color: palette.text }]}>Cidade</Text>
        <TextInput value={form.city} onChangeText={(city) => setForm((f) => ({ ...f, city }))} style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]} placeholder="Cidade" placeholderTextColor={palette.textMuted} />
        <View style={styles.chips}>
          {(['moto', 'carro', 'bicicleta'] as CourierRecord['vehicle'][]).map((vehicle) => (
            <Chip key={vehicle} label={vehicle} selected={form.vehicle === vehicle} onPress={() => setForm((f) => ({ ...f, vehicle }))} />
          ))}
        </View>
      </AdminDetailModal>
    </View>
  );
}

function Stat({ label, value, tone }: { label: string; value: string | number; tone: 'success' | 'info' | 'primary' | 'neutral' }) {
  const { palette } = useDuChef();
  const color = tone === 'success' ? palette.success : tone === 'info' ? palette.info : tone === 'primary' ? palette.primary : palette.text;
  return (
    <View style={[styles.stat, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <Text style={[styles.small, { color: palette.textMuted }]}>{label}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stat: { flexGrow: 1, flexBasis: 140, borderWidth: 1, borderRadius: Radii.md, padding: 10, gap: 3 },
  statValue: { fontFamily: Fonts.bold, fontSize: 18 },
  strong: { fontFamily: Fonts.semiBold, fontSize: 13.5 },
  small: { fontFamily: Fonts.regular, fontSize: 12.3, lineHeight: 17 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  label: { fontFamily: Fonts.semiBold, fontSize: 13 },
  input: { borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 12, paddingVertical: 9, fontFamily: Fonts.regular, fontSize: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
