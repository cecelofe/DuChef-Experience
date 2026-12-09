import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  Button,
  Chip,
  CleanImage,
  Divider,
  EmptyState,
  ErrorBanner,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { PageHeader, ScreenScroll, SectionCard, TwoColumn } from '@/src/components/ui/Layout';
import { SemanticIcon } from '@/src/components/ui/GastronomyIcon';
import { validateCoupon } from '@/src/services/pricing';
import { useCart } from '@/src/store/CartContext';
import { useDemoData } from '@/src/store/DemoDataContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatCentsBRL, Radii } from '@/src/theme/tokens';
import { FulfillmentMode } from '@/src/types/duchef';

type Step = 'cart' | 'review' | 'success';

const FULFILLMENT_LABEL: Record<FulfillmentMode, string> = {
  entrega_chef: 'Entrega pelo chef',
  entrega_parceiro_demo: 'Entrega parceira (demo)',
  retirada: 'Retirada no local',
};

/** Module-level so React purity rules see it as an event-side effect only. */
function createOrderCode(): string {
  const year = new Date().getFullYear();
  const sequence = String(Date.now()).slice(-6);
  return `PED-${year}-${sequence}`;
}

export default function CartScreen() {
  const router = useRouter();
  const { palette, userProfile, coupons, platformSettings, showToast } = useDuChef();
  const {
    items,
    itemCount,
    subtotalCents,
    fulfillmentMode,
    setFulfillmentMode,
    notes,
    setNotes,
    setQuantity,
    removeItem,
    clearCart,
    orders,
    placeOrder,
  } = useCart();
  const { addCartOrder, couriers, assignDelivery } = useDemoData();

  const [step, setStep] = useState<Step>('cart');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cartao_simulado' | 'pix_simulado'>('pix_simulado');
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [placedCode, setPlacedCode] = useState<string | null>(null);

  const couponResult = useMemo(() => {
    if (!appliedCouponCode) return null;
    return validateCoupon(appliedCouponCode, coupons, subtotalCents / 100);
  }, [appliedCouponCode, coupons, subtotalCents]);

  const discountCents = useMemo(() => {
    if (!couponResult?.valid || !couponResult.coupon) return 0;
    const coupon = couponResult.coupon;
    if (coupon.discountType === 'percent') {
      return Math.min(subtotalCents, Math.round((subtotalCents * coupon.value) / 100));
    }
    return Math.min(subtotalCents, Math.round(coupon.value * 100));
  }, [couponResult, subtotalCents]);

  const deliveryFeeCents =
    fulfillmentMode === 'retirada' ? 0 : fulfillmentMode === 'entrega_parceiro_demo' ? 2500 : 1500;
  const serviceFeeCents = Math.round(
    (subtotalCents * Math.max(0, platformSettings.clientServiceFeePercent)) / 100
  );
  const totalCents = Math.max(
    0,
    subtotalCents + deliveryFeeCents + serviceFeeCents - discountCents
  );

  const applyCoupon = () => {
    const check = validateCoupon(couponInput, coupons, subtotalCents / 100);
    if (!check.valid) {
      showToast('Cupom não aplicado', check.message, 'warning');
      setAppliedCouponCode(null);
      return;
    }
    setAppliedCouponCode(couponInput.trim().toUpperCase());
    showToast('Cupom aplicado', check.message, 'success');
  };

  const confirmOrder = () => {
    if (items.length === 0) return;
    const code = createOrderCode();
    const orderNotes = [
      notes.trim(),
      scheduledDate.trim() ? `Agendado para ${scheduledDate.trim()} ${scheduledTime.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' · ');
    placeOrder({
      code,
      items: items.map((item) => ({ ...item })),
      subtotalCents,
      deliveryFeeCents,
      serviceFeeCents,
      discountCents,
      totalCents,
      fulfillmentMode,
      paymentMethod,
      notes: orderNotes,
    });
    // V4: mirror the demo checkout into the shared local repository so Admin,
    // client history and migration exports see the same order.
    const v4Order = addCartOrder({
      code,
      clientName: userProfile.name,
      city: userProfile.city,
      items: items.map((item) => ({
        dishId: item.dishId,
        name: item.name,
        quantity: item.quantity,
        unitPriceCents: item.unitPriceCents,
      })),
      subtotalCents,
      deliveryFeeCents,
      serviceFeeCents,
      discountCents,
      totalCents,
      fulfillmentMode,
      paymentStatus: 'simulado_pago',
      status: 'confirmado',
      notes: orderNotes || 'Pedido criado na sacola demo.',
    });
    if (fulfillmentMode !== 'retirada') {
      const courier = couriers.find((item) => item.status === 'disponivel') ?? couriers[0];
      if (courier) {
        const pin = String(1000 + (code.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % 9000));
        assignDelivery({
          orderCode: v4Order.code,
          courierId: courier.id,
          city: userProfile.city,
          pin,
        });
      }
    }
    setPlacedCode(code);
    setStep('success');
    showToast('Pedido demonstrativo confirmado', code, 'success');
  };

  const summary = (
    <SectionCard title="Resumo do pedido" icon="pagamentos">
      <SummaryRow label={`Subtotal (${itemCount} itens)`} value={formatCentsBRL(subtotalCents)} />
      <SummaryRow label={FULFILLMENT_LABEL[fulfillmentMode]} value={formatCentsBRL(deliveryFeeCents)} />
      <SummaryRow
        label={`Taxa de serviço (${platformSettings.clientServiceFeePercent}%)`}
        value={formatCentsBRL(serviceFeeCents)}
      />
      <SummaryRow
        label={`Desconto${appliedCouponCode ? ` · ${appliedCouponCode}` : ''}`}
        value={discountCents > 0 ? `- ${formatCentsBRL(discountCents)}` : formatCentsBRL(0)}
        positive={discountCents > 0}
      />
      <Divider />
      <View style={styles.totalRow}>
        <Text style={[styles.totalLabel, { color: palette.text }]}>Total demonstrativo</Text>
        <Text style={[styles.totalValue, { color: palette.primary }]}>
          {formatCentsBRL(totalCents)}
        </Text>
      </View>
      <Text style={[styles.hint, { color: palette.textMuted }]}>
        Nenhuma cobrança real é processada. Valores calculados em centavos inteiros.
      </Text>
      {step === 'cart' ? (
        <Button
          label="Revisar pedido"
          iconRight="arrow-forward"
          onPress={() => setStep('review')}
          disabled={items.length === 0}
          fullWidth
        />
      ) : null}
    </SectionCard>
  );

  if (step === 'success') {
    return (
      <View style={{ flex: 1, backgroundColor: palette.background }}>
        <ScreenScroll>
          <PageHeader
            title="Pedido confirmado"
            subtitle="Pagamento simulado aprovado no ambiente demonstrativo"
            icon="pedidos"
            onBack={() => router.push('/client')}
          />
          <SectionCard title={`Código ${placedCode}`} icon="seguranca_alimentar" tone="secondary">
            <View style={styles.successIcon}>
              <Ionicons name="checkmark-circle" size={54} color={palette.success} />
            </View>
            <Text style={[styles.successTitle, { color: palette.text }]}>
              Tudo certo na demonstração!
            </Text>
            <Text style={[styles.hint, { color: palette.textSecondary }]}>
              O pedido foi registrado apenas neste dispositivo. O histórico abaixo fica disponível na
              sacola e pode ser limpo pelo Demo Center.
            </Text>
            <View style={styles.wrapRow}>
              <StatusPill label={`${paymentMethod === 'pix_simulado' ? 'PIX simulado' : 'Cartão simulado'}`} tone="success" />
              <StatusPill label={FULFILLMENT_LABEL[fulfillmentMode]} tone="info" />
            </View>
            <Divider />
            <Button label="Voltar ao início" onPress={() => router.push('/client')} fullWidth />
            <Button
              label="Ver histórico da sacola"
              variant="outline"
              onPress={() => setStep('cart')}
              fullWidth
            />
          </SectionCard>
        </ScreenScroll>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      <ScreenScroll>
        <PageHeader
          title={step === 'cart' ? 'Sacola' : 'Revisar pedido'}
          kicker="DUCHEF DELIVERY · DEMONSTRAÇÃO"
          subtitle="Pratos, quantidades e checkout com pagamento simulado."
          icon="delivery"
          onBack={() => (step === 'review' ? setStep('cart') : router.back())}
          right={<StatusPill label={`${itemCount} itens`} tone="primary" />}
        />

        {items.length === 0 ? (
          <View style={{ gap: 16 }}>
            <EmptyState
              icon="bag-handle-outline"
              title="Sua sacola está vazia"
              description="Adicione pratos a partir do perfil de um chef ou explore o marketplace para montar um pedido demonstrativo."
              actionLabel="Explorar chefes"
              onAction={() => router.push('/client/explore')}
            />
            {orders.length > 0 ? (
              <SectionCard title="Histórico de pedidos demo" icon="estoque" tone="secondary">
                {orders.map((order) => (
                  <View
                    key={order.code}
                    style={[styles.orderRow, { borderColor: palette.border }]}
                  >
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[styles.orderCode, { color: palette.text }]}>{order.code}</Text>
                      <Text style={[styles.hint, { color: palette.textMuted }]} numberOfLines={1}>
                        {order.items.length} pratos · {new Date(order.createdAt).toLocaleString('pt-BR')}
                      </Text>
                    </View>
                    <Text style={[styles.orderTotal, { color: palette.primary }]}>
                      {formatCentsBRL(order.totalCents)}
                    </Text>
                  </View>
                ))}
              </SectionCard>
            ) : null}
          </View>
        ) : (
          <TwoColumn
            main={
              <View style={{ gap: 14 }}>
                <SectionCard title="Itens da sacola" icon="marmitas">
                  {step === 'review' ? (
                    <ErrorBanner
                      title="Revise antes de confirmar"
                      message="Este checkout é demonstrativo. Endereço e pagamento não são enviados a terceiros."
                      tone="warning"
                    />
                  ) : null}
                  {items.map((item) => (
                    <View key={item.dishId} style={[styles.itemRow, { borderColor: palette.border }]}>
                      <CleanImage uri={item.image} style={styles.itemImg} label={item.name} />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={[styles.itemName, { color: palette.text }]} numberOfLines={2}>
                          {item.name}
                        </Text>
                        <Text style={[styles.hint, { color: palette.textMuted }]}>
                          {formatCentsBRL(item.unitPriceCents)} por unidade
                        </Text>
                        <View style={styles.qtyRow}>
                          <Pressable
                            onPress={() => setQuantity(item.dishId, item.quantity - 1)}
                            accessibilityLabel={`Diminuir ${item.name}`}
                            style={[styles.qtyBtn, { borderColor: palette.borderStrong }]}
                          >
                            <Ionicons name="remove" size={16} color={palette.text} />
                          </Pressable>
                          <Text style={[styles.qtyValue, { color: palette.text }]}>{item.quantity}</Text>
                          <Pressable
                            onPress={() => setQuantity(item.dishId, item.quantity + 1)}
                            accessibilityLabel={`Aumentar ${item.name}`}
                            style={[styles.qtyBtn, { borderColor: palette.borderStrong }]}
                          >
                            <Ionicons name="add" size={16} color={palette.text} />
                          </Pressable>
                          <Pressable
                            onPress={() => removeItem(item.dishId)}
                            style={{ marginLeft: 8 }}
                            accessibilityLabel={`Remover ${item.name}`}
                          >
                            <Text style={[styles.removeTxt, { color: palette.danger }]}>Remover</Text>
                          </Pressable>
                        </View>
                      </View>
                      <Text style={[styles.itemTotal, { color: palette.text }]}>
                        {formatCentsBRL(item.unitPriceCents * item.quantity)}
                      </Text>
                    </View>
                  ))}
                  <Button
                    label="Limpar sacola"
                    variant="ghost"
                    size="sm"
                    icon="trash-outline"
                    onPress={clearCart}
                  />
                </SectionCard>

                <SectionCard title="Entrega ou retirada" icon="localizacao">
                  <View style={styles.wrapRow}>
                    {(Object.keys(FULFILLMENT_LABEL) as FulfillmentMode[]).map((mode) => (
                      <Chip
                        key={mode}
                        label={FULFILLMENT_LABEL[mode]}
                        selected={fulfillmentMode === mode}
                        onPress={() => setFulfillmentMode(mode)}
                      />
                    ))}
                  </View>
                  {fulfillmentMode !== 'retirada' ? (
                    <>
                      <Text style={[styles.fieldLabel, { color: palette.text }]}>Endereço de entrega</Text>
                      <View
                        style={[
                          styles.readonlyBox,
                          { backgroundColor: palette.surfaceSecondary, borderColor: palette.border },
                        ]}
                      >
                        <SemanticIcon name="localizacao" size={17} color={palette.primary} />
                        <Text style={[styles.hint, { color: palette.text, flex: 1 }]}>
                          {userProfile.address}
                        </Text>
                      </View>
                    </>
                  ) : (
                    <Text style={[styles.hint, { color: palette.textSecondary }]}>
                      Retirada combinada diretamente com o profissional na demonstração.
                    </Text>
                  )}
                  <View style={styles.twoFields}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.fieldLabel, { color: palette.text }]}>Data desejada</Text>
                      <TextInput
                        value={scheduledDate}
                        onChangeText={setScheduledDate}
                        placeholder="AAAA-MM-DD"
                        placeholderTextColor={palette.textMuted}
                        style={[
                          styles.input,
                          {
                            color: palette.text,
                            borderColor: palette.border,
                            backgroundColor: palette.surfaceSecondary,
                          },
                        ]}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.fieldLabel, { color: palette.text }]}>Horário</Text>
                      <TextInput
                        value={scheduledTime}
                        onChangeText={setScheduledTime}
                        placeholder="HH:MM"
                        placeholderTextColor={palette.textMuted}
                        style={[
                          styles.input,
                          {
                            color: palette.text,
                            borderColor: palette.border,
                            backgroundColor: palette.surfaceSecondary,
                          },
                        ]}
                      />
                    </View>
                  </View>
                  <Text style={[styles.fieldLabel, { color: palette.text }]}>Observações</Text>
                  <TextInput
                    value={notes}
                    onChangeText={setNotes}
                    placeholder="Ex.: sem cebola, embalar separadamente..."
                    placeholderTextColor={palette.textMuted}
                    multiline
                    style={[
                      styles.textarea,
                      {
                        color: palette.text,
                        borderColor: palette.border,
                        backgroundColor: palette.surfaceSecondary,
                      },
                    ]}
                  />
                </SectionCard>

                {step === 'review' ? (
                  <SectionCard title="Pagamento simulado" icon="pagamentos">
                    <View style={styles.wrapRow}>
                      <Chip
                        label="PIX simulado"
                        icon="qr-code-outline"
                        selected={paymentMethod === 'pix_simulado'}
                        onPress={() => setPaymentMethod('pix_simulado')}
                      />
                      <Chip
                        label="Cartão simulado"
                        icon="card-outline"
                        selected={paymentMethod === 'cartao_simulado'}
                        onPress={() => setPaymentMethod('cartao_simulado')}
                      />
                    </View>
                    <ErrorBanner
                      title="Nenhuma cobrança real"
                      message="A confirmação gera apenas um recibo local demonstrativo."
                      tone="warning"
                    />
                    <Button
                      label={`Confirmar pedido · ${formatCentsBRL(totalCents)}`}
                      icon="checkmark-circle-outline"
                      onPress={confirmOrder}
                      fullWidth
                    />
                  </SectionCard>
                ) : null}
              </View>
            }
            aside={
              <View style={{ gap: 14 }}>
                {summary}
                <SectionCard title="Cupom demonstrativo" icon="gift">
                  <View style={styles.couponRow}>
                    <TextInput
                      value={couponInput}
                      onChangeText={setCouponInput}
                      autoCapitalize="characters"
                      placeholder="DUCHEF15"
                      placeholderTextColor={palette.textMuted}
                      style={[
                        styles.input,
                        {
                          flex: 1,
                          color: palette.text,
                          borderColor: palette.border,
                          backgroundColor: palette.surfaceSecondary,
                        },
                      ]}
                    />
                    <Button label="Aplicar" size="sm" onPress={applyCoupon} />
                  </View>
                  {couponResult && !couponResult.valid ? (
                    <Text style={[styles.hint, { color: palette.danger }]}>{couponResult.message}</Text>
                  ) : null}
                  {couponResult?.valid ? (
                    <Text style={[styles.hint, { color: palette.success }]}>Cupom aplicado: {couponResult.message}</Text>
                  ) : null}
                  <View style={styles.wrapRow}>
                    {coupons
                      .filter((c) => c.active)
                      .slice(0, 3)
                      .map((c) => (
                        <Chip
                          key={c.code}
                          label={c.code}
                          selected={appliedCouponCode === c.code}
                          onPress={() => {
                            setCouponInput(c.code);
                            setAppliedCouponCode(c.code);
                          }}
                        />
                      ))}
                  </View>
                </SectionCard>
              </View>
            }
          />
        )}
      </ScreenScroll>
    </View>
  );
}

function SummaryRow({
  label,
  value,
  positive,
}: {
  label: string;
  value: string;
  positive?: boolean;
}) {
  const { palette } = useDuChef();
  return (
    <View style={styles.summaryRow}>
      <Text style={[styles.hint, { color: palette.textSecondary, flex: 1 }]}>{label}</Text>
      <Text style={[styles.summaryValue, { color: positive ? palette.success : palette.text }]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  itemImg: { width: 64, height: 64, borderRadius: 10 },
  itemName: { fontFamily: Fonts.semiBold, fontSize: 14 },
  itemTotal: { fontFamily: Fonts.bold, fontSize: 14.5 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyValue: { fontFamily: Fonts.bold, fontSize: 14, minWidth: 20, textAlign: 'center' },
  removeTxt: { fontFamily: Fonts.semiBold, fontSize: 12 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  summaryValue: { fontFamily: Fonts.semiBold, fontSize: 13.5 },
  totalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  totalLabel: { fontFamily: Fonts.bold, fontSize: 15 },
  totalValue: { fontFamily: Fonts.bold, fontSize: 21 },
  hint: { fontFamily: Fonts.regular, fontSize: 12.5, lineHeight: 18 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fieldLabel: { fontFamily: Fonts.semiBold, fontSize: 13 },
  readonlyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  twoFields: { flexDirection: 'row', gap: 10 },
  input: {
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: Fonts.regular,
    fontSize: 14,
  },
  textarea: {
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: Fonts.regular,
    fontSize: 14,
    minHeight: 76,
    textAlignVertical: 'top',
  },
  couponRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  orderCode: { fontFamily: Fonts.semiBold, fontSize: 13.5 },
  orderTotal: { fontFamily: Fonts.bold, fontSize: 14 },
  successIcon: { alignItems: 'center', paddingVertical: 8 },
  successTitle: { fontFamily: Fonts.bold, fontSize: 20, textAlign: 'center' },
});
