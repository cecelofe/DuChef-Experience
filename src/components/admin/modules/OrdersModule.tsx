import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AdminDetailModal,
  AdminFilterChips,
  AdminModuleHeader,
  AdminTable,
  AdminToolbar,
  InfoRow,
} from '@/src/components/admin/AdminUI';
import { Button, StatusPill } from '@/src/components/ui/CleanPrimitives';
import { BOOKING_STATUS_META } from '@/src/services/bookingRules';
import { canAdminPerform } from '@/src/services/privacyAndAudit';
import { rowsToCsv } from '@/src/services/demoExport';
import { saveTextFile } from '@/src/services/fileSave';
import { useDemoData } from '@/src/store/DemoDataContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';
import { Booking, QuoteProposal } from '@/src/types/duchef';
import { DemoEventRecord, V4CartOrderRecord, V4OrderStatus } from '@/src/types/v4';

type OrderKind = 'booking' | 'cart' | 'proposal' | 'event';

interface UnifiedOrder {
  id: string;
  kind: OrderKind;
  code: string;
  client: string;
  professional: string;
  date: string;
  totalCents: number;
  status: string;
  payment: string;
  raw: Booking | V4CartOrderRecord | QuoteProposal | DemoEventRecord;
}

const CART_NEXT: Record<V4OrderStatus, V4OrderStatus[]> = {
  confirmado: ['em_preparo', 'cancelado'],
  em_preparo: ['saiu_entrega', 'cancelado'],
  saiu_entrega: ['entregue', 'cancelado'],
  entregue: [],
  cancelado: [],
};

export function OrdersModule() {
  const { palette, platformSettings, bookings, proposals, chefs, cancelBooking, showToast } = useDuChef();
  const store = useDemoData();
  const role = platformSettings.activeAdminRole;
  const canUpdate = canAdminPerform(role, 'orders', 'update');
  const canExport = canAdminPerform(role, 'orders', 'export');

  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [detail, setDetail] = useState<UnifiedOrder | null>(null);

  const rows = useMemo<UnifiedOrder[]>(() => {
    const bookingRows: UnifiedOrder[] = bookings.map((booking) => ({
      id: `booking:${booking.id}`,
      kind: 'booking',
      code: booking.code,
      client: booking.clientName,
      professional: chefs.find((c) => c.id === booking.chefId)?.name ?? booking.chefId,
      date: `${formatDateBR(booking.date)} ${booking.time}`,
      totalCents: booking.totalPriceCents,
      status: BOOKING_STATUS_META[booking.status].label,
      payment: booking.paymentStatus,
      raw: booking,
    }));
    const cartRows: UnifiedOrder[] = store.cartOrders.map((order) => ({
      id: `cart:${order.id}`,
      kind: 'cart',
      code: order.code,
      client: order.clientName,
      professional: 'Sacola / cozinha demo',
      date: order.createdAt.slice(0, 10),
      totalCents: order.totalCents,
      status: order.status,
      payment: order.paymentStatus,
      raw: order,
    }));
    const proposalRows: UnifiedOrder[] = proposals.map((proposal) => ({
      id: `proposal:${proposal.id}`,
      kind: 'proposal',
      code: proposal.code,
      client: proposal.clientName,
      professional: chefs.find((c) => c.id === proposal.chefId)?.name ?? proposal.chefId,
      date: `${formatDateBR(proposal.date)} ${proposal.time}`,
      totalCents: proposal.estimatedTotalCents,
      status: proposal.status,
      payment: '—',
      raw: proposal,
    }));
    const eventRows: UnifiedOrder[] = store.events.map((event) => ({
      id: `event:${event.id}`,
      kind: 'event',
      code: event.code,
      client: event.clientName,
      professional: store.teams.find((t) => t.id === event.teamId)?.roles[0]?.professionalName ?? 'Equipe demo',
      date: `${formatDateBR(event.date)} ${event.time}`,
      totalCents: event.budgetCents,
      status: event.status,
      payment: '—',
      raw: event,
    }));
    return [...bookingRows, ...cartRows, ...proposalRows, ...eventRows];
  }, [bookings, proposals, chefs, store.cartOrders, store.events, store.teams]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (kindFilter !== 'all' && row.kind !== kindFilter) return false;
      if (statusFilter !== 'all' && !row.status.toLowerCase().includes(statusFilter)) return false;
      if (!q) return true;
      return `${row.code} ${row.client} ${row.professional} ${row.status}`.toLowerCase().includes(q);
    });
  }, [rows, search, kindFilter, statusFilter]);

  const totals = useMemo(() => {
    const active = filtered.filter((row) => !row.status.toLowerCase().includes('cancel'));
    return {
      count: active.length,
      gmvCents: active.reduce((acc, row) => acc + row.totalCents, 0),
      ticketCents: active.length ? Math.round(active.reduce((acc, row) => acc + row.totalCents, 0) / active.length) : 0,
    };
  }, [filtered]);

  const exportCsv = async () => {
    if (!canExport) return;
    const data = filtered.map((row) => ({
      tipo: row.kind,
      codigo: row.code,
      cliente: row.client,
      profissional: row.professional,
      data: row.date,
      total_cents: row.totalCents,
      status: row.status,
      pagamento: row.payment,
    }));
    const result = await saveTextFile('duchef-pedidos-unificados.csv', rowsToCsv(data), 'text/csv');
    if (result === 'unavailable') {
      showToast('Exportação indisponível', 'Este ambiente não permite salvar arquivos.', 'warning');
      return;
    }
    store.logAdminAction({
      actorRole: role,
      action: 'ORDERS_EXPORTED',
      entity: 'orders',
      entityId: 'csv',
      summary: `${data.length} pedidos/reservas exportados.`,
    });
    showToast('CSV exportado', `${data.length} registros`, 'success');
  };

  const advanceCart = (order: V4CartOrderRecord) => {
    if (!canUpdate) return;
    const next = CART_NEXT[order.status].find((status) => status !== 'cancelado');
    if (!next) return;
    store.updateCartOrderStatus(order.id, next);
    store.logAdminAction({
      actorRole: role,
      action: 'CART_ORDER_STATUS',
      entity: 'cart_order',
      entityId: order.id,
      summary: `${order.code}: ${order.status} → ${next}`,
    });
    showToast('Pedido atualizado', `${order.code}: ${next}`, 'info');
    setDetail(null);
  };

  const cancelCart = (order: V4CartOrderRecord) => {
    if (!canUpdate || !CART_NEXT[order.status].includes('cancelado')) return;
    store.updateCartOrderStatus(order.id, 'cancelado');
    store.logAdminAction({
      actorRole: role,
      action: 'CART_ORDER_CANCELLED',
      entity: 'cart_order',
      entityId: order.id,
      summary: `${order.code} cancelado.`,
    });
    showToast('Pedido cancelado', order.code, 'info');
    setDetail(null);
  };

  const cancelBookingAdmin = (booking: Booking) => {
    if (!canUpdate) return;
    const result = cancelBooking(booking.id, 'Cancelamento administrativo demo');
    if (result.ok) {
      store.logAdminAction({
        actorRole: role,
        action: 'BOOKING_CANCELLED',
        entity: 'booking',
        entityId: booking.id,
        summary: `${booking.code} cancelado pelo Admin.`,
      });
    }
    setDetail(null);
  };

  return (
    <View style={{ gap: 12 }}>
      <AdminModuleHeader
        title="Pedidos & Reservas"
        subtitle="Central unificada de sacola, reservas, propostas e eventos, com regras de transição preservadas."
        badge={`${rows.length} registros`}
        actions={<Button label="Exportar CSV" size="sm" variant="outline" icon="download-outline" onPress={exportCsv} disabled={!canExport} />}
      />
      <View style={styles.statsRow}>
        <Stat label="Registros filtrados" value={String(totals.count)} />
        <Stat label="GMV filtrado" value={formatBRL(totals.gmvCents / 100)} />
        <Stat label="Ticket médio" value={formatBRL(totals.ticketCents / 100)} />
      </View>
      <AdminToolbar search={search} onSearch={setSearch} placeholder="Buscar código, cliente, profissional...">
        <AdminFilterChips
          options={[
            { value: 'all', label: 'Todos os tipos' },
            { value: 'booking', label: 'Reservas' },
            { value: 'cart', label: 'Sacola' },
            { value: 'proposal', label: 'Propostas' },
            { value: 'event', label: 'Eventos' },
          ]}
          value={kindFilter}
          onChange={setKindFilter}
        />
        <AdminFilterChips
          options={[
            { value: 'all', label: 'Todos os status' },
            { value: 'solicit', label: 'Solicitados' },
            { value: 'aceit', label: 'Aceitos' },
            { value: 'prepar', label: 'Preparo' },
            { value: 'entreg', label: 'Entregues' },
            { value: 'cancel', label: 'Cancelados' },
          ]}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      </AdminToolbar>
      <AdminTable
        columns={[
          { key: 'code', label: 'Código', width: 145, render: (row) => <Text style={[styles.strong, { color: palette.text }]}>{row.code}</Text> },
          { key: 'kind', label: 'Tipo', width: 90, render: (row) => <StatusPill label={row.kind} tone="neutral" /> },
          { key: 'client', label: 'Cliente', flex: 1.2, render: (row) => <Text style={[styles.small, { color: palette.text }]} numberOfLines={1}>{row.client}</Text> },
          { key: 'professional', label: 'Profissional', flex: 1.2, render: (row) => <Text style={[styles.small, { color: palette.textSecondary }]} numberOfLines={1}>{row.professional}</Text> },
          { key: 'date', label: 'Data', width: 135, render: (row) => <Text style={[styles.small, { color: palette.text }]}>{row.date}</Text> },
          { key: 'total', label: 'Valor', width: 105, render: (row) => <Text style={[styles.small, { color: palette.text }]}>{formatBRL(row.totalCents / 100)}</Text> },
          { key: 'status', label: 'Status', width: 140, render: (row) => <StatusPill label={row.status} tone={row.status.toLowerCase().includes('cancel') ? 'danger' : row.status.toLowerCase().includes('entreg') ? 'success' : 'info'} /> },
          { key: 'actions', label: 'Ações', width: 110, render: (row) => <Button label="Detalhes" size="sm" variant="ghost" onPress={() => setDetail(row)} /> },
        ]}
        rows={filtered}
        keyExtractor={(row) => row.id}
        pageSize={10}
        emptyTitle="Nenhum pedido encontrado"
      />

      <AdminDetailModal
        visible={Boolean(detail)}
        title={detail?.code ?? 'Pedido'}
        subtitle={detail ? `${detail.kind} · ${detail.client}` : undefined}
        onClose={() => setDetail(null)}
        wide
        footer={
          detail ? (
            <>
              <Button label="Fechar" variant="outline" onPress={() => setDetail(null)} />
              {detail.kind === 'cart' ? (
                <>
                  <Button
                    label="Avançar etapa"
                    onPress={() => advanceCart(detail.raw as V4CartOrderRecord)}
                    disabled={!canUpdate || CART_NEXT[(detail.raw as V4CartOrderRecord).status].filter((s) => s !== 'cancelado').length === 0}
                  />
                  <Button
                    label="Cancelar pedido"
                    variant="danger"
                    onPress={() => cancelCart(detail.raw as V4CartOrderRecord)}
                    disabled={!canUpdate || !CART_NEXT[(detail.raw as V4CartOrderRecord).status].includes('cancelado')}
                  />
                </>
              ) : null}
              {detail.kind === 'booking' ? (
                <Button
                  label="Cancelar reserva"
                  variant="danger"
                  onPress={() => cancelBookingAdmin(detail.raw as Booking)}
                  disabled={!canUpdate || (detail.raw as Booking).status === 'cancelado' || (detail.raw as Booking).status === 'concluido'}
                />
              ) : null}
            </>
          ) : null
        }
      >
        {detail ? (
          <View style={{ gap: 6 }}>
            <InfoRow label="Tipo" value={detail.kind} />
            <InfoRow label="Cliente" value={detail.client} />
            <InfoRow label="Profissional" value={detail.professional} />
            <InfoRow label="Data" value={detail.date} />
            <InfoRow label="Valor" value={formatBRL(detail.totalCents / 100)} />
            <InfoRow label="Status" value={<StatusPill label={detail.status} tone="info" />} />
            <InfoRow label="Pagamento" value={detail.payment} />
            {detail.kind === 'booking' ? (
              <>
                <InfoRow label="Endereço" value={(detail.raw as Booking).address} />
                <InfoRow label="Convidados" value={String((detail.raw as Booking).guests)} />
                <InfoRow label="Restrições" value={(detail.raw as Booking).allergies.join(', ') || 'Nenhuma'} />
                <InfoRow label="Obs." value={(detail.raw as Booking).dietaryNotes} />
              </>
            ) : null}
            {detail.kind === 'cart' ? (
              <>
                <InfoRow label="Itens" value={String((detail.raw as V4CartOrderRecord).items.length)} />
                <InfoRow label="Entrega" value={(detail.raw as V4CartOrderRecord).fulfillmentMode} />
                <InfoRow label="Observações" value={(detail.raw as V4CartOrderRecord).notes} />
              </>
            ) : null}
            {detail.kind === 'proposal' ? (
              <InfoRow label="Observação do chef" value={(detail.raw as QuoteProposal).chefNote} />
            ) : null}
            {detail.kind === 'event' ? (
              <InfoRow label="Convidados" value={String((detail.raw as DemoEventRecord).guests)} />
            ) : null}
            <Text style={[styles.small, { color: palette.textMuted }]}>
              Ações administrativas respeitam as transições e travas financeiras do domínio demonstrativo.
            </Text>
          </View>
        ) : null}
      </AdminDetailModal>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const { palette } = useDuChef();
  return (
    <View style={[styles.stat, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <Text style={[styles.small, { color: palette.textMuted }]}>{label}</Text>
      <Text style={[styles.statValue, { color: palette.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stat: { flexGrow: 1, flexBasis: 160, borderWidth: 1, borderRadius: Radii.md, padding: 10, gap: 3 },
  statValue: { fontFamily: Fonts.bold, fontSize: 18 },
  strong: { fontFamily: Fonts.semiBold, fontSize: 13.5 },
  small: { fontFamily: Fonts.regular, fontSize: 12.3, lineHeight: 17 },
});
