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
import { Button, Chip, StatusPill } from '@/src/components/ui/CleanPrimitives';
import { canAdminPerform } from '@/src/services/privacyAndAudit';
import { useDemoData } from '@/src/store/DemoDataContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts } from '@/src/theme/tokens';
import { Review } from '@/src/types/duchef';

export function ReviewsModule() {
  const { palette, platformSettings, reviews, chefs, toggleReviewVisibility, showToast } = useDuChef();
  const store = useDemoData();
  const role = platformSettings.activeAdminRole;
  const canUpdate = canAdminPerform(role, 'reviews', 'update');
  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [visibility, setVisibility] = useState('all');
  const [detail, setDetail] = useState<Review | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((review) => {
      if (ratingFilter !== 'all' && Math.floor(review.rating) !== Number(ratingFilter)) return false;
      if (visibility === 'visible' && !review.visible) return false;
      if (visibility === 'hidden' && review.visible) return false;
      if (!q) return true;
      return `${review.authorName} ${review.comment} ${chefs.find((c) => c.id === review.chefId)?.name ?? ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [reviews, ratingFilter, visibility, search, chefs]);

  const toggle = (review: Review) => {
    if (!canUpdate) return;
    toggleReviewVisibility(review.id);
    store.logAdminAction({
      actorRole: role,
      action: review.visible ? 'REVIEW_HIDDEN' : 'REVIEW_RESTORED',
      entity: 'review',
      entityId: review.id,
      summary: `${review.authorName}: ${review.visible ? 'ocultada' : 'restaurada'}.`,
    });
    showToast(review.visible ? 'Avaliação ocultada' : 'Avaliação restaurada', review.authorName, 'info');
    setDetail(null);
  };

  return (
    <View style={{ gap: 12 }}>
      <AdminModuleHeader
        title="Avaliações & moderação"
        subtitle="Pesquisa, filtros, paginação, ocultação justificada e restauração."
        badge={`${reviews.length} avaliações`}
      />
      <AdminToolbar search={search} onSearch={setSearch} placeholder="Buscar autor, chef ou comentário...">
        <AdminFilterChips
          options={[
            { value: 'all', label: 'Todas as notas' },
            { value: '5', label: '5★' },
            { value: '4', label: '4★' },
            { value: '3', label: '3★' },
          ]}
          value={ratingFilter}
          onChange={setRatingFilter}
        />
        <AdminFilterChips
          options={[
            { value: 'all', label: 'Visibilidade' },
            { value: 'visible', label: 'Visíveis' },
            { value: 'hidden', label: 'Ocultas' },
          ]}
          value={visibility}
          onChange={setVisibility}
        />
      </AdminToolbar>
      <AdminTable
        columns={[
          { key: 'author', label: 'Autor', flex: 1, render: (row) => (
            <View>
              <Text style={[styles.strong, { color: palette.text }]}>{row.authorName}</Text>
              <Text style={[styles.small, { color: palette.textMuted }]}>{row.authorCity} · {row.date}</Text>
            </View>
          ) },
          { key: 'chef', label: 'Profissional', flex: 1.2, render: (row) => <Text style={[styles.small, { color: palette.text }]}>{chefs.find((c) => c.id === row.chefId)?.name ?? row.chefId}</Text> },
          { key: 'rating', label: 'Nota', width: 80, render: (row) => <Text style={[styles.strong, { color: palette.text }]}>★ {row.rating.toFixed(1)}</Text> },
          { key: 'comment', label: 'Comentário', flex: 2, render: (row) => <Text style={[styles.small, { color: palette.textSecondary }]} numberOfLines={2}>{row.comment}</Text> },
          { key: 'visibility', label: 'Moderação', width: 120, render: (row) => <StatusPill label={row.visible ? 'Visível' : 'Oculta'} tone={row.visible ? 'success' : 'warning'} /> },
          { key: 'actions', label: 'Ações', width: 150, render: (row) => (
            <View style={styles.actions}>
              <Button label="Detalhes" size="sm" variant="ghost" onPress={() => setDetail(row)} />
              <Button label={row.visible ? 'Ocultar' : 'Restaurar'} size="sm" variant="outline" onPress={() => toggle(row)} disabled={!canUpdate} />
            </View>
          ) },
        ]}
        rows={filtered}
        keyExtractor={(row) => row.id}
        pageSize={10}
        emptyTitle="Nenhuma avaliação encontrada"
      />

      <AdminDetailModal
        visible={Boolean(detail)}
        title={detail ? `Avaliação · ${detail.authorName}` : 'Avaliação'}
        subtitle={detail ? `${detail.eventType} · ${detail.date}` : undefined}
        onClose={() => setDetail(null)}
        footer={
          detail ? (
            <>
              <Button label="Fechar" variant="outline" onPress={() => setDetail(null)} />
              <Button
                label={detail.visible ? 'Ocultar com justificativa' : 'Restaurar avaliação'}
                variant={detail.visible ? 'danger' : 'primary'}
                onPress={() => toggle(detail)}
                disabled={!canUpdate}
              />
            </>
          ) : null
        }
      >
        {detail ? (
          <View style={{ gap: 7 }}>
            <InfoRow label="Profissional" value={chefs.find((c) => c.id === detail.chefId)?.name ?? detail.chefId} />
            <InfoRow label="Nota" value={`★ ${detail.rating.toFixed(1)}`} />
            <InfoRow label="Visibilidade" value={<StatusPill label={detail.visible ? 'Visível' : 'Oculta'} tone={detail.visible ? 'success' : 'warning'} />} />
            <InfoRow label="Reserva vinculada" value={detail.bookingId ?? 'Sem vínculo explícito na demo'} />
            <Text style={[styles.small, { color: palette.textSecondary }]}>{detail.comment}</Text>
            <View style={styles.chips}>
              {detail.tags.map((tag) => <Chip key={tag} label={tag} selected={false} onPress={() => undefined} />)}
            </View>
            <Text style={[styles.small, { color: palette.textMuted }]}>
              A moderação é local e auditada. Avaliações sem atendimento elegível são sinalizadas para revisão antes de publicação real.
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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
