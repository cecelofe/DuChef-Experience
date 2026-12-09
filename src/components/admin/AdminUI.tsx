import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { Button, Chip, StatusPill } from '@/src/components/ui/CleanPrimitives';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii } from '@/src/theme/tokens';

export function AdminModuleHeader({
  title,
  subtitle,
  actions,
  badge,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  badge?: string;
}) {
  const { palette } = useDuChef();
  return (
    <View style={styles.moduleHeader}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={styles.titleRow}>
          <Text style={[styles.moduleTitle, { color: palette.text }]}>{title}</Text>
          {badge ? <StatusPill label={badge} tone="primary" /> : null}
        </View>
        {subtitle ? (
          <Text style={[styles.moduleSub, { color: palette.textSecondary }]}>{subtitle}</Text>
        ) : null}
      </View>
      {actions ? <View style={styles.actionsRow}>{actions}</View> : null}
    </View>
  );
}

export function AdminToolbar({
  search,
  onSearch,
  placeholder = 'Buscar...',
  children,
}: {
  search: string;
  onSearch: (value: string) => void;
  placeholder?: string;
  children?: React.ReactNode;
}) {
  const { palette } = useDuChef();
  return (
    <View style={{ gap: 10 }}>
      <View style={[styles.searchBox, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}>
        <Ionicons name="search-outline" size={17} color={palette.textMuted} />
        <TextInput
          value={search}
          onChangeText={onSearch}
          placeholder={placeholder}
          placeholderTextColor={palette.textMuted}
          style={[styles.searchInput, { color: palette.text }]}
        />
        {search ? (
          <Pressable onPress={() => onSearch('')} hitSlop={8}>
            <Ionicons name="close-circle" size={17} color={palette.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {children ? <View style={styles.filterRow}>{children}</View> : null}
    </View>
  );
}

export interface AdminColumn<T> {
  key: string;
  label: string;
  render: (row: T) => React.ReactNode;
  flex?: number;
  width?: number;
  hideOnMobile?: boolean;
}

export function AdminTable<T>({
  columns,
  rows,
  keyExtractor,
  pageSize = 10,
  emptyTitle = 'Nenhum registro',
  emptyDescription = 'Ajuste os filtros ou cadastre um novo registro demonstrativo.',
  onRowPress,
  title,
}: {
  columns: AdminColumn<T>[];
  rows: T[];
  keyExtractor: (row: T) => string;
  pageSize?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  onRowPress?: (row: T) => void;
  title?: string;
}) {
  const { palette } = useDuChef();
  const { isDesktop } = useResponsive();
  const [page, setPage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const visibleRows = useMemo(
    () => rows.slice(safePage * pageSize, safePage * pageSize + pageSize),
    [rows, safePage, pageSize]
  );

  return (
    <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      {title ? (
        <View style={styles.tableTitleRow}>
          <Text style={[styles.tableTitle, { color: palette.text }]}>{title}</Text>
          <Text style={[styles.countTxt, { color: palette.textMuted }]}>{rows.length} registros</Text>
        </View>
      ) : null}
      {rows.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="file-tray-outline" size={28} color={palette.textMuted} />
          <Text style={[styles.emptyTitle, { color: palette.text }]}>{emptyTitle}</Text>
          <Text style={[styles.emptyDesc, { color: palette.textSecondary }]}>{emptyDescription}</Text>
        </View>
      ) : isDesktop ? (
        <View>
          <View style={[styles.headerRow, { borderBottomColor: palette.border }]}>
            {columns.map((column) => (
              <View
                key={column.key}
                style={[
                  styles.cell,
                  column.width ? { width: column.width, flex: 0 } : { flex: column.flex ?? 1 },
                ]}
              >
                <Text style={[styles.headerTxt, { color: palette.textMuted }]} numberOfLines={1}>
                  {column.label}
                </Text>
              </View>
            ))}
          </View>
          {visibleRows.map((row, index) => (
            <Pressable
              key={keyExtractor(row)}
              onPress={onRowPress ? () => onRowPress(row) : undefined}
              style={({ pressed }) => [
                styles.dataRow,
                {
                  borderBottomColor: palette.border,
                  backgroundColor: pressed ? palette.surfaceSecondary : 'transparent',
                  opacity: index === visibleRows.length - 1 ? 0.96 : 1,
                },
              ]}
            >
              {columns.map((column) => (
                <View
                  key={column.key}
                  style={[
                    styles.cell,
                    column.width ? { width: column.width, flex: 0 } : { flex: column.flex ?? 1 },
                  ]}
                >
                  {column.render(row)}
                </View>
              ))}
            </Pressable>
          ))}
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {visibleRows.map((row) => (
            <Pressable
              key={keyExtractor(row)}
              onPress={onRowPress ? () => onRowPress(row) : undefined}
              style={[styles.mobileCard, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}
            >
              {columns
                .filter((c) => !c.hideOnMobile)
                .map((column) => (
                  <View key={column.key} style={styles.mobileRow}>
                    <Text style={[styles.mobileLabel, { color: palette.textMuted }]}>{column.label}</Text>
                    <View style={styles.mobileValue}>{column.render(row)}</View>
                  </View>
                ))}
            </Pressable>
          ))}
        </View>
      )}
      {rows.length > pageSize ? (
        <AdminPagination page={safePage} totalPages={totalPages} onChange={setPage} total={rows.length} />
      ) : null}
    </View>
  );
}

export function AdminPagination({
  page,
  totalPages,
  onChange,
  total,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  total: number;
}) {
  const { palette } = useDuChef();
  return (
    <View style={[styles.pagination, { borderTopColor: palette.border }]}>
      <Text style={[styles.countTxt, { color: palette.textMuted }]}>
        Página {page + 1} de {totalPages} · {total} registros
      </Text>
      <View style={styles.actionsRow}>
        <Button
          label="Anterior"
          size="sm"
          variant="outline"
          onPress={() => onChange(Math.max(0, page - 1))}
          disabled={page === 0}
        />
        <Button
          label="Próxima"
          size="sm"
          variant="outline"
          onPress={() => onChange(Math.min(totalPages - 1, page + 1))}
          disabled={page >= totalPages - 1}
        />
      </View>
    </View>
  );
}

export function AdminDetailModal({
  visible,
  title,
  subtitle,
  onClose,
  children,
  footer,
  wide,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  const { palette } = useDuChef();
  const { isDesktop } = useResponsive();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}>
        <View
          style={[
            styles.modalSheet,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
              maxWidth: wide ? 820 : 560,
            },
          ]}
        >
          <View style={styles.modalHeader}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.modalTitle, { color: palette.text }]}>{title}</Text>
              {subtitle ? (
                <Text style={[styles.moduleSub, { color: palette.textSecondary }]}>{subtitle}</Text>
              ) : null}
            </View>
            <Pressable onPress={onClose} hitSlop={8} accessibilityLabel="Fechar">
              <Ionicons name="close" size={22} color={palette.textSecondary} />
            </Pressable>
          </View>
          <ScrollView
            style={{ maxHeight: isDesktop ? 560 : 500 }}
            contentContainerStyle={{ gap: 12, paddingBottom: 4 }}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
          {footer ? <View style={styles.modalFooter}>{footer}</View> : null}
        </View>
      </View>
    </Modal>
  );
}

export function AdminConfirmModal({
  visible,
  title,
  message,
  confirmLabel = 'Confirmar',
  destructive,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { palette } = useDuChef();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}>
        <View style={[styles.modalSheet, { backgroundColor: palette.surface, borderColor: palette.border, maxWidth: 440 }]}>
          <Text style={[styles.modalTitle, { color: palette.text }]}>{title}</Text>
          <Text style={[styles.moduleSub, { color: palette.textSecondary }]}>{message}</Text>
          <View style={styles.modalFooter}>
            <Button label="Cancelar" variant="outline" onPress={onCancel} />
            <Button
              label={confirmLabel}
              variant={destructive ? 'danger' : 'primary'}
              onPress={onConfirm}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function AdminFilterChips({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {options.map((option) => (
        <Chip
          key={option.value}
          label={option.label}
          selected={value === option.value}
          onPress={() => onChange(option.value)}
        />
      ))}
    </ScrollView>
  );
}

export function AdminBarChart({
  data,
  height = 140,
  valuePrefix = 'R$',
}: {
  data: { label: string; value: number }[];
  height?: number;
  valuePrefix?: string;
}) {
  const { palette } = useDuChef();
  const max = Math.max(1, ...data.map((d) => d.value));
  const barWidth = Math.max(14, Math.min(40, 420 / Math.max(1, data.length) - 8));
  const gap = 12;
  const width = Math.max(320, data.length * (barWidth + gap));
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <Svg width={width} height={height + 40}>
        {data.map((item, index) => {
          const barHeight = Math.max(4, (item.value / max) * height);
          const x = index * (barWidth + gap) + 6;
          return (
            <React.Fragment key={`${item.label}-${index}`}>
              <Rect
                x={x}
                y={height - barHeight + 4}
                width={barWidth}
                height={barHeight}
                rx={5}
                fill={palette.primary}
                opacity={0.85}
              />
              <SvgText
                x={x + barWidth / 2}
                y={height + 20}
                fontSize={10}
                fill={palette.textMuted}
                textAnchor="middle"
              >
                {item.label}
              </SvgText>
              <SvgText
                x={x + barWidth / 2}
                y={Math.max(12, height - barHeight - 4)}
                fontSize={9}
                fill={palette.textSecondary}
                textAnchor="middle"
              >
                {valuePrefix === 'R$' ? formatBRL(item.value) : `${item.value}`}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </ScrollView>
  );
}

export function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  const { palette } = useDuChef();
  return (
    <View style={styles.infoRow}>
      <Text style={[styles.infoLabel, { color: palette.textMuted }]}>{label}</Text>
      <View style={styles.infoValue}>{typeof value === 'string' ? <Text style={[styles.infoValueTxt, { color: palette.text }]}>{value}</Text> : value}</View>
    </View>
  );
}

export function AdminSection({ title, children }: { title: string; children: React.ReactNode }) {
  const { palette } = useDuChef();
  return (
    <View style={[styles.adminSection, { borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}>
      <Text style={[styles.adminSectionTitle, { color: palette.text }]}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  moduleHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
    marginBottom: 14,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  moduleTitle: { fontFamily: Fonts.bold, fontSize: 22, letterSpacing: -0.3 },
  moduleSub: { fontFamily: Fonts.regular, fontSize: 13, lineHeight: 18, marginTop: 2 },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: { flex: 1, fontFamily: Fonts.regular, fontSize: 14 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tableCard: { borderWidth: 1, borderRadius: Radii.md, overflow: 'hidden' },
  tableTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  tableTitle: { fontFamily: Fonts.bold, fontSize: 14 },
  countTxt: { fontFamily: Fonts.regular, fontSize: 12 },
  headerRow: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1 },
  headerTxt: { fontFamily: Fonts.semiBold, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5 },
  dataRow: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, alignItems: 'center' },
  cell: { paddingRight: 8, minWidth: 0 },
  mobileCard: { borderWidth: 1, borderRadius: Radii.md, padding: 11, gap: 7 },
  mobileRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  mobileLabel: { fontFamily: Fonts.medium, fontSize: 12, flex: 1 },
  mobileValue: { flex: 1.4, alignItems: 'flex-end' },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    flexWrap: 'wrap',
  },
  emptyBox: { padding: 24, alignItems: 'center', gap: 5 },
  emptyTitle: { fontFamily: Fonts.bold, fontSize: 15 },
  emptyDesc: { fontFamily: Fonts.regular, fontSize: 12.5, textAlign: 'center', lineHeight: 18 },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  modalSheet: { width: '100%', borderRadius: Radii.xl, borderWidth: 1, padding: 18, gap: 12 },
  modalHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  modalTitle: { fontFamily: Fonts.bold, fontSize: 18 },
  modalFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 4 },
  infoLabel: { fontFamily: Fonts.medium, fontSize: 12.5, flex: 1 },
  infoValue: { flex: 1.4, alignItems: 'flex-end' },
  infoValueTxt: { fontFamily: Fonts.semiBold, fontSize: 13, textAlign: 'right' },
  adminSection: { borderWidth: 1, borderRadius: Radii.md, padding: 12, gap: 8 },
  adminSectionTitle: { fontFamily: Fonts.bold, fontSize: 14 },
});
