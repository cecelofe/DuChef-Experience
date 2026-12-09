import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import {
  Button,
  Chip,
  EmptyState,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { PageHeader, ResponsiveGrid, ScreenScroll, SectionCard, StatTile } from '@/src/components/ui/Layout';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useDemoData } from '@/src/store/DemoDataContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii } from '@/src/theme/tokens';
import { DeliveryAssignmentRecord } from '@/src/types/v4';

export default function CourierScreen() {
  const router = useRouter();
  const { isDesktop } = useResponsive();
  const { palette, showToast } = useDuChef();
  const {
    couriers,
    deliveryAssignments,
    setCourierStatus,
    updateAssignmentStatus,
    logAdminAction,
  } = useDemoData();
  const [courierId, setCourierId] = useState(couriers[0]?.id ?? '');
  const [pinInput, setPinInput] = useState('');
  const courier = couriers.find((item) => item.id === courierId) ?? couriers[0];

  const myAssignments = useMemo(
    () => deliveryAssignments.filter((assignment) => assignment.courierId === courier?.id),
    [deliveryAssignments, courier?.id]
  );

  const update = (assignment: DeliveryAssignmentRecord, status: DeliveryAssignmentRecord['status']) => {
    updateAssignmentStatus(assignment.id, status);
    logAdminAction({
      actorRole: 'pro',
      action: 'COURIER_ASSIGNMENT_ACTION',
      entity: 'delivery_assignment',
      entityId: assignment.id,
      summary: `${assignment.orderCode}: ${assignment.status} → ${status}`,
    });
    showToast('Entrega atualizada', `${assignment.orderCode}: ${status}`, 'info');
  };

  const confirmPin = (assignment: DeliveryAssignmentRecord) => {
    if (pinInput.trim() !== assignment.pin) {
      showToast('PIN inválido', 'Confira o código de entrega demonstrativo.', 'warning');
      return;
    }
    update(assignment, 'entregue');
    setPinInput('');
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      <ScreenScroll>
        <PageHeader
          title="DuChef Entregador"
          kicker="AMBIENTE DEMONSTRATIVO · SEM LOGÍSTICA REAL"
          subtitle="Fila de entregas, aceite, retirada, rota, PIN e ganhos simulados."
          icon="delivery"
          onBack={() => router.back()}
          right={<StatusPill label="Offline · demo" tone="warning" />}
        />

        <ResponsiveGrid columns={isDesktop ? 3 : 2} gap={12}>
          <StatTile label="Entregadores" value={String(couriers.length)} icon="delivery" tone="primary" />
          <StatTile label="Minhas entregas" value={String(myAssignments.length)} icon="pedidos" />
          <StatTile
            label="Ganhos demo"
            value={formatBRL((courier?.earningsCents ?? 0) / 100)}
            icon="carteira"
            tone="success"
          />
        </ResponsiveGrid>

        <View style={{ marginTop: 14 }}>
          <SectionCard title="Perfil de entregador" subtitle="Troque o perfil para testar a fila" icon="crm">
            <View style={styles.wrapRow}>
              {couriers.map((item) => (
                <Chip
                  key={item.id}
                  label={`${item.name} · ${item.city}`}
                  selected={courier?.id === item.id}
                  onPress={() => setCourierId(item.id)}
                />
              ))}
            </View>
            {courier ? (
              <View style={styles.profileRow}>
                <Ionicons name="bicycle-outline" size={26} color={palette.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.name, { color: palette.text }]}>{courier.name}</Text>
                  <Text style={[styles.hint, { color: palette.textSecondary }]}>
                    {courier.vehicle} · {courier.city} · ★ {courier.rating.toFixed(2)} · {courier.deliveries} entregas
                  </Text>
                </View>
                <StatusPill label={courier.status} tone={courier.status === 'disponivel' ? 'success' : courier.status === 'em_entrega' ? 'info' : 'neutral'} />
              </View>
            ) : null}
            <View style={styles.wrapRow}>
              {courier ? (
                <>
                  <Button
                    label={courier.status === 'offline' ? 'Ficar disponível' : 'Ficar offline'}
                    size="sm"
                    variant="outline"
                    onPress={() => setCourierStatus(courier.id, courier.status === 'offline' ? 'disponivel' : 'offline')}
                  />
                  <Button
                    label="Central de migração"
                    size="sm"
                    variant="ghost"
                    onPress={() => router.push('/admin?module=data_migration')}
                  />
                </>
              ) : null}
            </View>
          </SectionCard>
        </View>

        <View style={{ marginTop: 14 }}>
          <SectionCard title="Minha fila" subtitle="Ações transicionam apenas pelos estados permitidos" icon="agenda">
            {myAssignments.length === 0 ? (
              <EmptyState
                icon="bicycle-outline"
                title="Nenhuma entrega atribuída"
                description="A operação administrativa pode atribuir pedidos a este entregador no módulo Entregadores."
                actionLabel="Abrir Admin"
                onAction={() => router.push('/admin?module=couriers')}
              />
            ) : (
              myAssignments.map((assignment) => (
                <View key={assignment.id} style={[styles.assignment, { borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.orderCode, { color: palette.text }]}>{assignment.orderCode}</Text>
                    <StatusPill label={assignment.status} tone={assignment.status === 'entregue' ? 'success' : assignment.status === 'falha' || assignment.status === 'recusada' ? 'danger' : 'warning'} />
                  </View>
                  <Text style={[styles.hint, { color: palette.textSecondary }]}>
                    {assignment.city} · tentativas {assignment.attempts} · PIN {assignment.pin}
                  </Text>
                  <Text style={[styles.hint, { color: palette.textMuted }]}>{assignment.notes}</Text>
                  <View style={styles.wrapRow}>
                    {assignment.status === 'pendente' ? (
                      <>
                        <Button label="Aceitar" size="sm" onPress={() => update(assignment, 'aceita')} />
                        <Button label="Recusar" size="sm" variant="outline" onPress={() => update(assignment, 'recusada')} />
                      </>
                    ) : null}
                    {assignment.status === 'aceita' ? (
                      <Button label="Registrar retirada" size="sm" onPress={() => update(assignment, 'retirada')} />
                    ) : null}
                    {assignment.status === 'retirada' ? (
                      <Button label="Sair para rota" size="sm" onPress={() => update(assignment, 'em_rota')} />
                    ) : null}
                    {assignment.status === 'em_rota' ? (
                      <>
                        <TextInput
                          value={pinInput}
                          onChangeText={setPinInput}
                          placeholder="PIN"
                          placeholderTextColor={palette.textMuted}
                          style={[styles.pinInput, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surface }]}
                        />
                        <Button label="Confirmar entrega" size="sm" onPress={() => confirmPin(assignment)} />
                        <Button label="Registrar ausência" size="sm" variant="danger" onPress={() => update(assignment, 'falha')} />
                      </>
                    ) : null}
                    {assignment.status === 'falha' ? (
                      <Button label="Reagendar" size="sm" variant="outline" onPress={() => update(assignment, 'pendente')} />
                    ) : null}
                  </View>
                </View>
              ))
            )}
          </SectionCard>
        </View>

        <View style={{ marginTop: 14 }}>
          <SectionCard title="Regras da demonstração" icon="seguranca_alimentar" tone="secondary">
            <Text style={[styles.hint, { color: palette.textSecondary }]}>
              Nenhuma entrega real, empresa de logística ou pagamento é acionado. Os ganhos e PINs são sintéticos.
              O PIN acima é exibido apenas para facilitar a demonstração; em produção ele ficaria com o cliente.
            </Text>
          </SectionCard>
        </View>
      </ScreenScroll>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  name: { fontFamily: Fonts.bold, fontSize: 16 },
  hint: { fontFamily: Fonts.regular, fontSize: 12.5, lineHeight: 18 },
  assignment: { borderWidth: 1, borderRadius: Radii.md, padding: 12, gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  orderCode: { fontFamily: Fonts.bold, fontSize: 14.5 },
  pinInput: { width: 84, borderWidth: 1, borderRadius: Radii.sm, paddingHorizontal: 10, paddingVertical: 8, fontFamily: Fonts.semiBold, fontSize: 14, textAlign: 'center' },
});
