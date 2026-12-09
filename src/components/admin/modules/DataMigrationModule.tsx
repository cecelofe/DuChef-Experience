import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AdminModuleHeader,
  AdminTable,
  InfoRow,
} from '@/src/components/admin/AdminUI';
import {
  Button,
  Chip,
  ErrorBanner,
  SectionTitle,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { canAdminPerform } from '@/src/services/privacyAndAudit';
import { pickTextFile, saveTextFile } from '@/src/services/fileSave';
import {
  bundleChecksum,
  bundleFilename,
  bundleToSql,
  buildDemoExport,
  exportSummary,
  manifestToCsv,
  rowsToCsv,
  schemaManifest,
  subsetExport,
  validateExportBundle,
} from '@/src/services/demoExport';
import { useDemoData } from '@/src/store/DemoDataContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, Radii } from '@/src/theme/tokens';
import { DemoStoreState } from '@/src/types/v4';
import { buildLocalSnapshot, parseLocalSnapshot } from '@/src/services/localSnapshot';

const FUTURE_APIS = [
  ['PostgreSQL / Supabase', 'Banco relacional + RLS, pacote SQL pronto'],
  ['Asaas', 'Pagamentos e repasses reais (não conectado)'],
  ['Google Maps ou OSM', 'Geocodificação, rotas e ETA'],
  ['Expo Push', 'Notificações push nativas'],
  ['Resend', 'E-mails transacionais'],
  ['Gemini', 'IA multimodal/assistente'],
  ['DeepSeek', 'IA textual alternativa'],
  ['ViaCEP', 'Validação de CEP'],
  ['WhatsApp Business', 'Canal de atendimento'],
  ['Storage S3/Supabase', 'Imagens, anexos e backups'],
  ['Monitoramento', 'Logs, métricas, tracing e alertas'],
];

export function DataMigrationModule() {
  const { palette, chefs, categories, dishes, bookings, proposals, conversations, coupons, payouts, supportTickets, disputes, recurringPlans, reviews, platformSettings, userProfile, showToast } = useDuChef();
  const store = useDemoData();
  const [selectedCollection, setSelectedCollection] = useState('chefs');
  const [importPreview, setImportPreview] = useState<{
    name: string;
    ok: boolean;
    errors: string[];
    counts: Record<string, number>;
    snapshot?: ReturnType<typeof buildLocalSnapshot>;
  } | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const role = platformSettings.activeAdminRole;
  const canExport = canAdminPerform(role, 'data_migration', 'export');

  const bundle = useMemo(
    () =>
      buildDemoExport({
        store,
        chefs,
        categories,
        dishes: dishes.map((d) => ({
          id: d.id,
          chefId: d.chefId,
          categoryId: d.categoryId,
          name: d.name,
          priceEstimate: d.priceEstimate,
        })),
        bookings,
        proposals,
        conversations,
        coupons,
        payouts,
        supportTickets,
        disputes,
        recurringPlans,
        reviews,
        settings: platformSettings,
        userProfile,
      }),
    [
      store,
      chefs,
      categories,
      dishes,
      bookings,
      proposals,
      conversations,
      coupons,
      payouts,
      supportTickets,
      disputes,
      recurringPlans,
      reviews,
      platformSettings,
      userProfile,
    ]
  );

  const validation = useMemo(() => validateExportBundle(bundle), [bundle]);
  const totalRecords = Object.values(bundle.counts).reduce((acc, value) => acc + value, 0);
  const collectionNames = Object.keys(bundle.collections).sort();
  const historyRows = store.exportHistory;

  const record = (
    kind: 'json' | 'csv' | 'sql' | 'validation',
    records: number,
    note: string
  ) => {
    store.recordExport({ kind, records, note, checksum: bundleChecksum(bundle) });
    store.logAdminAction({
      actorRole: role,
      action: `DATA_EXPORT_${kind.toUpperCase()}`,
      entity: 'data_migration',
      entityId: bundle.metadata.schemaVersion,
      summary: `${note} · ${records} registros`,
    });
  };

  const exportJson = async () => {
    if (!canExport) return;
    const result = await saveTextFile(
      bundleFilename(bundle, 'json'),
      JSON.stringify(bundle, null, 2),
      'application/json'
    );
    if (result === 'unavailable') {
      showToast('Exportação indisponível', 'Este ambiente não permite salvar arquivos.', 'warning');
      return;
    }
    record('json', totalRecords, 'Pacote completo JSON exportado');
    showToast('JSON gerado', `${totalRecords} registros · ${result}`, 'success');
  };

  const exportCsv = async () => {
    if (!canExport) return;
    const rows = bundle.collections[selectedCollection] ?? [];
    const csv = rowsToCsv(rows);
    const result = await saveTextFile(
      `duchef-v4-${selectedCollection}.csv`,
      csv,
      'text/csv'
    );
    if (result === 'unavailable') {
      showToast('Exportação indisponível', 'Este ambiente não permite salvar arquivos.', 'warning');
      return;
    }
    record('csv', rows.length, `CSV da coleção ${selectedCollection}`);
    showToast('CSV gerado', `${selectedCollection}: ${rows.length} linhas`, 'success');
  };

  const exportSql = async () => {
    if (!canExport) return;
    const sql = bundleToSql(bundle);
    const result = await saveTextFile(bundleFilename(bundle, 'sql'), sql, 'application/sql');
    if (result === 'unavailable') {
      showToast('Exportação indisponível', 'Este ambiente não permite salvar arquivos.', 'warning');
      return;
    }
    record('sql', totalRecords, 'Pacote SQL demonstrativo gerado');
    showToast('Pacote SQL gerado', 'Importação demonstrativa pronta (não aplicada).', 'success');
  };

  const exportDomainJson = async () => {
    if (!canExport) return;
    const domainBundle = subsetExport(bundle, [selectedCollection]);
    const result = await saveTextFile(
      bundleFilename(domainBundle, 'json'),
      JSON.stringify(domainBundle, null, 2),
      'application/json'
    );
    if (result === 'unavailable') {
      showToast('Exportação indisponível', 'Este ambiente não permite salvar arquivos.', 'warning');
      return;
    }
    record('json', domainBundle.collections[selectedCollection]?.length ?? 0, `Domínio ${selectedCollection}`);
    showToast('Domínio exportado', `${selectedCollection} · ${result}`, 'success');
  };

  const exportSchema = async () => {
    if (!canExport) return;
    const content = JSON.stringify(schemaManifest(bundle), null, 2);
    const result = await saveTextFile('duchef-v4-schema-manifest.json', content, 'application/json');
    if (result === 'unavailable') {
      showToast('Exportação indisponível', 'Este ambiente não permite salvar arquivos.', 'warning');
      return;
    }
    record('json', 0, 'Manifesto de schema (sem dados)');
    showToast('Manifesto de schema gerado', result, 'success');
  };

  const exportManifest = async () => {
    if (!canExport) return;
    const result = await saveTextFile('duchef-v4-manifest.csv', manifestToCsv(bundle), 'text/csv');
    if (result === 'unavailable') {
      showToast('Exportação indisponível', 'Este ambiente não permite salvar arquivos.', 'warning');
      return;
    }
    record('csv', totalRecords, 'Manifesto de contagens e rejeições');
    showToast('Manifesto CSV gerado', result, 'success');
  };

  const exportSnapshot = async () => {
    if (!canExport) return;
    const snapshot = buildLocalSnapshot(store as unknown as DemoStoreState);
    const result = await saveTextFile(
      `duchef-v4-local-snapshot-${snapshot.exportedAt.slice(0, 10)}.json`,
      JSON.stringify(snapshot, null, 2),
      'application/json'
    );
    if (result === 'unavailable') {
      showToast('Exportação indisponível', 'Este ambiente não permite salvar arquivos.', 'warning');
      return;
    }
    record('json', Object.values(snapshot.store).reduce((acc, value) => acc + (Array.isArray(value) ? value.length : 0), 0), 'Snapshot local validado');
    showToast('Snapshot local gerado', result, 'success');
  };

  const chooseSnapshot = async () => {
    if (!canExport) return;
    const file = await pickTextFile('application/json');
    if (!file) {
      showToast('Importação local indisponível', 'Selecione um JSON no navegador ou use o nativo com Share.', 'warning');
      return;
    }
    const parsed = parseLocalSnapshot(file.text);
    setImportPreview({
      name: file.name,
      ok: parsed.ok,
      errors: parsed.errors,
      counts: parsed.counts,
      snapshot: parsed.snapshot,
    });
    showToast(
      parsed.ok ? 'Snapshot validado' : 'Snapshot inválido',
      parsed.ok ? 'Prévia pronta; nada foi aplicado ainda.' : parsed.errors[0],
      parsed.ok ? 'success' : 'error'
    );
  };

  const applySnapshot = () => {
    if (!importPreview?.snapshot || !importPreview.ok) return;
    const result = store.importV4Snapshot(importPreview.snapshot);
    showToast(
      result.ok ? 'Snapshot aplicado localmente' : 'Falha na importação',
      result.ok ? 'Dados locais substituídos após validação.' : result.errors[0],
      result.ok ? 'success' : 'error'
    );
    if (result.ok) setImportPreview(null);
  };

  const runDryRun = () => {
    record(
      'validation',
      validation.counts ? Object.values(validation.counts).reduce((a, b) => a + b, 0) : 0,
      validation.ok ? 'Dry-run aprovado' : 'Dry-run com inconsistências'
    );
    showToast(
      validation.ok ? 'Dry-run aprovado' : 'Dry-run encontrou problemas',
      validation.ok ? 'Relacionamentos e centavos consistentes.' : validation.errors[0],
      validation.ok ? 'success' : 'error'
    );
  };

  return (
    <View style={{ gap: 14 }}>
      <AdminModuleHeader
        title="Dados & Migração"
        subtitle="Inventário local, exportação JSON/CSV/SQL e validação para a futura V4 real."
        badge={`schema ${bundle.metadata.schemaVersion}`}
        actions={<StatusPill label="Offline · sem banco" tone="warning" />}
      />

      <View style={[styles.banner, { backgroundColor: palette.warningSoft, borderColor: palette.warning }]}>
        <Ionicons name="shield-checkmark-outline" size={18} color={palette.warning} />
        <Text style={[styles.bannerTxt, { color: palette.warning }]}>
          Nenhum banco externo está conectado. As exportações são geradas apenas neste dispositivo e não são enviadas para nenhum servidor.
        </Text>
      </View>

      <View style={styles.statGrid}>
        <MiniStat label="Coleções" value={String(collectionNames.length)} />
        <MiniStat label="Registros locais" value={String(totalRecords)} />
        <MiniStat label="Reservas" value={String(bookings.length)} />
        <MiniStat label="Empresas" value={String(store.companies.length)} />
        <MiniStat label="Eventos" value={String(store.events.length)} />
        <MiniStat label="Entregadores" value={String(store.couriers.length)} />
      </View>

      <View style={styles.twoCol}>
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <SectionTitle title="Integridade do pacote" subtitle={`${exportSummary(bundle)}`} />
          <InfoRow label="Validação" value={<StatusPill label={validation.ok ? 'Aprovado' : 'Com erros'} tone={validation.ok ? 'success' : 'danger'} />} />
          <InfoRow label="UUIDs determinísticos" value={String(Object.keys(bundle.idMap).length)} />
          <InfoRow label="Erros" value={String(validation.errors.length)} />
          <InfoRow label="Avisos" value={String(validation.warnings.length)} />
          <InfoRow label="Último backup local" value={historyRows[0]?.createdAt?.slice(0, 16).replace('T', ' ') ?? 'Nenhum'} />
          <InfoRow label="Checksum SHA-256" value={`${bundleChecksum(bundle).slice(0, 20)}…`} />
          <InfoRow label="Rejeições explícitas SQL" value={String(bundle.manifest.totals.sqlRejected)} />
          {validation.errors.length > 0 ? (
            <ErrorBanner
              title="Inconsistências encontradas"
              message={validation.errors.slice(0, 3).join(' · ')}
            />
          ) : (
            <Text style={[styles.hint, { color: palette.textSecondary }]}>
              Chaves, relacionamentos de chef e valores em centavos foram validados localmente.
            </Text>
          )}
          <View style={styles.wrapRow}>
            <Button
              label="Executar dry-run"
              variant="outline"
              size="sm"
              icon="play-outline"
              onPress={runDryRun}
              disabled={!canExport}
            />
            <Button
              label="Exportar JSON"
              size="sm"
              icon="download-outline"
              onPress={exportJson}
              disabled={!canExport}
            />
            <Button
              label="Gerar SQL"
              size="sm"
              variant="secondary"
              icon="server-outline"
              onPress={exportSql}
              disabled={!canExport}
            />
            <Button
              label="JSON do domínio"
              size="sm"
              variant="outline"
              icon="albums-outline"
              onPress={exportDomainJson}
              disabled={!canExport}
            />
            <Button
              label="Manifesto schema"
              size="sm"
              variant="outline"
              icon="document-outline"
              onPress={exportSchema}
              disabled={!canExport}
            />
            <Button
              label="Manifesto CSV"
              size="sm"
              variant="outline"
              icon="list-outline"
              onPress={exportManifest}
              disabled={!canExport}
            />
          </View>
          {!canExport ? (
            <ErrorBanner
              title="Permissão insuficiente"
              message={`O papel ${role} não pode exportar dados nesta demonstração.`}
              tone="warning"
            />
          ) : null}
        </View>

        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <SectionTitle title="Exportar CSV" subtitle="Escolha uma coleção" />
          <View style={styles.wrapRow}>
            {collectionNames.map((name) => (
              <Chip
                key={name}
                label={`${name} (${bundle.counts[name] ?? 0})`}
                selected={selectedCollection === name}
                onPress={() => setSelectedCollection(name)}
              />
            ))}
          </View>
          <Button
            label="Baixar CSV da coleção"
            variant="outline"
            size="sm"
            icon="document-text-outline"
            onPress={exportCsv}
            disabled={!canExport}
          />
          <Text style={[styles.hint, { color: palette.textMuted }]}>
            Cada arquivo é gerado a partir dos dados locais; nenhuma tabela remota é consultada.
          </Text>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <SectionTitle title="Snapshot local e importação validada" subtitle="Backup íntegro do repositório local, sem servidor" />
        <View style={styles.wrapRow}>
          <Button label="Exportar snapshot" size="sm" icon="save-outline" onPress={exportSnapshot} disabled={!canExport} />
          <Button label="Selecionar snapshot" size="sm" variant="outline" icon="folder-open-outline" onPress={chooseSnapshot} disabled={!canExport} />
        </View>
        {importPreview ? (
          <View style={{ gap: 6 }}>
            <Text style={[styles.hint, { color: importPreview.ok ? palette.success : palette.danger }]}>
              {importPreview.name}: {importPreview.ok ? 'válido para prévia' : 'inválido'}
            </Text>
            {importPreview.errors.slice(0, 3).map((error) => (
              <Text key={error} style={[styles.hint, { color: palette.danger }]}>{error}</Text>
            ))}
            {importPreview.ok ? (
              <>
                <Text style={[styles.hint, { color: palette.textSecondary }]}>
                  {Object.entries(importPreview.counts).map(([key, count]) => `${key}: ${count}`).join(' · ')}
                </Text>
                <Button label="Aplicar snapshot validado" size="sm" onPress={applySnapshot} />
              </>
            ) : null}
          </View>
        ) : (
          <Text style={[styles.hint, { color: palette.textMuted }]}>
            A importação lê apenas um JSON local, valida formato/checksum e substitui o repositório V4 após confirmação.
          </Text>
        )}
      </View>

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <SectionTitle
          title="Inventário de entidades"
          subtitle="Contagem derivada dos repositórios locais"
          actionLabel={showGuide ? 'Ocultar guia' : 'Guia de instalação'}
          onAction={() => setShowGuide((value) => !value)}
        />
        <View style={styles.countGrid}>
          {collectionNames.map((name) => (
            <View key={name} style={[styles.countTile, { backgroundColor: palette.surfaceSecondary }]}>
              <Text style={[styles.countName, { color: palette.textSecondary }]} numberOfLines={1}>
                {name}
              </Text>
              <Text style={[styles.countValue, { color: palette.text }]}>{bundle.counts[name] ?? 0}</Text>
            </View>
          ))}
        </View>
      </View>

      {showGuide ? (
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <SectionTitle title="Guia de instalação futura" subtitle="Nada será aplicado automaticamente" />
          <Text style={[styles.codeBlock, { color: palette.text, backgroundColor: palette.surfaceSecondary }]}>
            {'1. Revise database/INSTALL_POSTGRESQL.sql ou INSTALL_SUPABASE.sql\n2. Execute as migrações em ambiente descartável\n3. Aplique seeds apenas em staging\n4. Importe o JSON/SQL gerado como dado demonstrativo\n5. Ative providers reais somente após autenticação, RLS e backups\n6. Nunca execute este pacote em produção sem revisão'}
          </Text>
          <Text style={[styles.hint, { color: palette.textSecondary }]}>
            Os arquivos SQL completos estão no pacote do projeto em database/. O app não executa comandos SQL.
          </Text>
        </View>
      ) : null}

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <SectionTitle title="Histórico de exportações" subtitle={`${historyRows.length} registros locais`} />
        <AdminTable
          columns={[
            { key: 'kind', label: 'Tipo', render: (row) => <StatusPill label={String(row.kind)} tone="info" />, width: 110 },
            { key: 'records', label: 'Registros', render: (row) => <Text style={[styles.cellTxt, { color: palette.text }]}>{String(row.records)}</Text>, width: 100 },
            { key: 'note', label: 'Observação', render: (row) => <Text style={[styles.cellTxt, { color: palette.textSecondary }]} numberOfLines={2}>{String(row.note)}</Text>, flex: 2 },
            { key: 'checksum', label: 'Checksum', render: (row) => <Text style={[styles.cellTxt, { color: palette.textMuted }]}>{String(row.checksum)}</Text>, width: 110 },
            { key: 'createdAt', label: 'Data', render: (row) => <Text style={[styles.cellTxt, { color: palette.textMuted }]}>{String(row.createdAt).slice(0, 16).replace('T', ' ')}</Text>, width: 150 },
          ]}
          rows={historyRows}
          keyExtractor={(row) => row.id}
          pageSize={6}
          emptyTitle="Nenhuma exportação ainda"
          emptyDescription="Gere um JSON, CSV ou SQL para registrar o primeiro pacote."
        />
      </View>

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <SectionTitle title="Inventário de APIs futuras" subtitle="Contratos documentados; nenhuma credencial solicitada" />
        <View style={{ gap: 7 }}>
          {FUTURE_APIS.map(([name, description]) => (
            <View key={name} style={styles.apiRow}>
              <StatusPill label={name} tone="neutral" />
              <Text style={[styles.hint, { color: palette.textSecondary, flex: 1 }]}>{description}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  const { palette } = useDuChef();
  return (
    <View style={[styles.miniStat, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <Text style={[styles.miniLabel, { color: palette.textMuted }]}>{label}</Text>
      <Text style={[styles.miniValue, { color: palette.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderWidth: 1, borderRadius: Radii.md, padding: 11 },
  bannerTxt: { fontFamily: Fonts.medium, fontSize: 12.5, lineHeight: 18, flex: 1 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  twoCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { flexGrow: 1, flexBasis: 360, borderWidth: 1, borderRadius: Radii.md, padding: 13, gap: 10 },
  miniStat: { flexGrow: 1, flexBasis: 130, borderWidth: 1, borderRadius: Radii.md, padding: 10, gap: 3 },
  miniLabel: { fontFamily: Fonts.medium, fontSize: 11.5 },
  miniValue: { fontFamily: Fonts.bold, fontSize: 18 },
  hint: { fontFamily: Fonts.regular, fontSize: 12.5, lineHeight: 18 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  countGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  countTile: { flexGrow: 1, flexBasis: 140, borderRadius: Radii.sm, padding: 9, gap: 2 },
  countName: { fontFamily: Fonts.medium, fontSize: 11 },
  countValue: { fontFamily: Fonts.bold, fontSize: 16 },
  codeBlock: { fontFamily: Fonts.regular, fontSize: 12.5, lineHeight: 19, borderRadius: Radii.sm, padding: 12 },
  cellTxt: { fontFamily: Fonts.regular, fontSize: 12.5 },
  apiRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
});
